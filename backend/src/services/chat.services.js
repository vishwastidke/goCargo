import { and, desc, eq, lt, ne, or, sql } from 'drizzle-orm';
import { db } from '../db/index.js';
import {
  bookings,
  containers,
  chatMessages,
  chatReads,
  shipperProfile,
  lspProfile,
} from '../db/schema.js';
import { ApiError } from '../utils/api-error.js';
import { CHAT, CHAT_ERROR, isChatOpen } from '../utils/constants.js';
import { expireIfOverdue } from './booking.services.js';
import { BookingStatusEnum, THREAD_LIST_LIMIT, PREVIEW_LENGTH } from '../utils/constants.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function loadBookingForChat(bookingId, userId) {
  if (!UUID_RE.test(bookingId)) throw new ApiError(404, 'Booking not found');

  const [row] = await db
    .select({
      id: bookings.id,
      status: bookings.status,
      holdExpiresAt: bookings.holdExpiresAt,
      shipperId: bookings.shipperId,
      lspId: containers.lspId,
    })
    .from(bookings)
    .innerJoin(containers, eq(containers.id, bookings.containerId))
    .where(eq(bookings.id, bookingId))
    .limit(1);

  if (!row || (row.shipperId !== userId && row.lspId !== userId)) {
    throw new ApiError(404, 'Booking not found');
  }

  const status = await expireIfOverdue(row);
  return { ...row, status };
}

export async function sendMessageService({ bookingId, userId, message, clientId }) {
  // Validate
  const text = typeof message === 'string' ? message.trim() : '';
  if (text.length < 1 || text.length > CHAT.MAX_LENGTH) {
    throw new ApiError(
      400,
      `Message must be 1 to ${CHAT.MAX_LENGTH} characters`,
      'VALIDATION_ERROR',
    );
  }
  const cid = typeof clientId === 'string' && clientId ? clientId.slice(0, 40) : null;

  // Access and open check
  const booking = await loadBookingForChat(bookingId, userId);
  if (!isChatOpen(booking.status)) {
    throw new ApiError(409, 'This chat is closed.', CHAT_ERROR.CHAT_CLOSED);
  }

  // Save. Same clientId from the same sender = same message (safe retry).
  let [saved] = await db
    .insert(chatMessages)
    .values({ bookingId, senderId: userId, message: text, clientId: cid })
    .onConflictDoNothing()
    .returning();

  if (!saved && cid) {
    [saved] = await db
      .select()
      .from(chatMessages)
      .where(and(eq(chatMessages.senderId, userId), eq(chatMessages.clientId, cid)))
      .limit(1);
  }

  const recipientId = userId === booking.shipperId ? booking.lspId : booking.shipperId;

  return { message: saved, recipientId, booking };
}

export async function getMessagesService({ bookingId, userId, before }) {
  const booking = await loadBookingForChat(bookingId, userId);
  let cursor = null;
  if (before) {
    cursor = new Date(before);
    if (Number.isNaN(cursor.getTime())) {
      throw new ApiError(400, 'Invalid cursor', 'VALIDATION_ERROR');
    }
  }

  const where = cursor
    ? and(eq(chatMessages.bookingId, bookingId), lt(chatMessages.createdAt, cursor))
    : eq(chatMessages.bookingId, bookingId);

  // One extra row tells us if another page exists
  const rows = await db
    .select()
    .from(chatMessages)
    .where(where)
    .orderBy(desc(chatMessages.createdAt))
    .limit(CHAT.PAGE_SIZE + 1);

  const hasMore = rows.length > CHAT.PAGE_SIZE;
  const messages = hasMore ? rows.slice(0, CHAT.PAGE_SIZE) : rows;
  const nextCursor = hasMore ? messages[messages.length - 1].createdAt : null;

  return { messages, nextCursor, isOpen: isChatOpen(booking.status) };
}

export async function markChatReadService({ bookingId, userId }) {
  await loadBookingForChat(bookingId, userId);

  const now = new Date();
  await db
    .insert(chatReads)
    .values({ userId, bookingId, lastReadAt: now })
    .onConflictDoUpdate({
      target: [chatReads.userId, chatReads.bookingId],
      set: { lastReadAt: now },
    });

  return { lastReadAt: now };
}

// Used by the socket server before letting someone join a booking room
export async function canAccessBooking(bookingId, userId) {
  if (typeof bookingId !== 'string' || !UUID_RE.test(bookingId)) return false;

  const [row] = await db
    .select({ shipperId: bookings.shipperId, lspId: containers.lspId })
    .from(bookings)
    .innerJoin(containers, eq(containers.id, bookings.containerId))
    .where(eq(bookings.id, bookingId))
    .limit(1);

  return !!row && (row.shipperId === userId || row.lspId === userId);
}

export async function listThreadsService(userId) {
  // Small sub-queries that look at the newest message of each booking.
  const lastMessageAt = sql`(select m.created_at from chat_messages m
      where m.booking_id = ${bookings.id}
      order by m.created_at desc limit 1)`.mapWith(chatMessages.createdAt);

  const lastMessageText = sql`(select m.message from chat_messages m
      where m.booking_id = ${bookings.id}
      order by m.created_at desc limit 1)`;

  const lastSenderId = sql`(select m.sender_id from chat_messages m
      where m.booking_id = ${bookings.id}
      order by m.created_at desc limit 1)`;

  // Unread = a message from the other person, newer than my last read time
  const unread = sql`exists (select 1 from chat_messages m
      where m.booking_id = ${bookings.id}
        and m.sender_id <> ${userId}
        and m.created_at > coalesce(
          (select r.last_read_at from chat_reads r
            where r.user_id = ${userId} and r.booking_id = ${bookings.id}),
          'epoch'::timestamp))`;

  const rows = await db
    .select({
      id: bookings.id,
      status: bookings.status,
      holdExpiresAt: bookings.holdExpiresAt,
      createdAt: bookings.createdAt,
      shipperId: bookings.shipperId,
      origin: containers.originTerminal,
      destination: containers.destinationTerminal,
      shipperCompany: shipperProfile.companyName,
      containerId: containers.id,
      lspCompany: lspProfile.companyName,
      lastMessageAt,
      lastMessageText,
      lastSenderId,
      unread,
    })
    .from(bookings)
    .innerJoin(containers, eq(containers.id, bookings.containerId))
    .innerJoin(shipperProfile, eq(shipperProfile.userId, bookings.shipperId))
    .innerJoin(lspProfile, eq(lspProfile.userId, containers.lspId))
    .where(or(eq(bookings.shipperId, userId), eq(containers.lspId, userId)))
    .orderBy(desc(sql`coalesce(${lastMessageAt}, ${bookings.createdAt})`))
    .limit(THREAD_LIST_LIMIT);

  const now = new Date();

  return rows.map((r) => {
    // A hold past its time counts as expired even if the sweep hasn't run yet
    const status =
      r.status === BookingStatusEnum.HELD && r.holdExpiresAt && r.holdExpiresAt <= now
        ? BookingStatusEnum.EXPIRED
        : r.status;

    const iAmShipper = r.shipperId === userId;
    const text = r.lastMessageText;

    return {
      bookingId: r.id,
      containerId: r.containerId,
      iAmShipper: iAmShipper ? true : false,
      status,
      isOpen: isChatOpen(status),
      origin: r.origin,
      destination: r.destination,
      counterpartyName: iAmShipper ? r.lspCompany : r.shipperCompany,
      lastMessage: r.lastMessageAt
        ? {
            preview: text.length > PREVIEW_LENGTH ? text.slice(0, PREVIEW_LENGTH) + '…' : text,
            at: r.lastMessageAt,
            fromMe: r.lastSenderId === userId,
          }
        : null,
      unread: r.unread,
    };
  });
}

export async function hasUnreadService(userId) {
  const rows = await db
    .select({ one: sql`1` })
    .from(chatMessages)
    .innerJoin(bookings, eq(bookings.id, chatMessages.bookingId))
    .innerJoin(containers, eq(containers.id, bookings.containerId))
    .where(
      and(
        or(eq(bookings.shipperId, userId), eq(containers.lspId, userId)),
        ne(chatMessages.senderId, userId),
        sql`${chatMessages.createdAt} > coalesce(
          (select r.last_read_at from chat_reads r
            where r.user_id = ${userId} and r.booking_id = ${chatMessages.bookingId}),
          'epoch'::timestamp)`,
      ),
    )
    .limit(1);

  return rows.length > 0;
}
