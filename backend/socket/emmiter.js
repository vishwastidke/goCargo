import { CHAT_EVENTS, ROOMS } from '../src/utils/constants.js';

let io = null;

export function setIO(instance) {
  io = instance;
}

function safeEmit(room, event, payload) {
  try {
    io?.to(room).emit(event, payload);
  } catch (err) {
    console.error(`[socket] emit failed (${event})`, err.message);
  }
}

export const emitToBooking = (bookingId, event, payload) => {
  safeEmit(ROOMS.booking(bookingId), event, payload);
};

export const emitToUser = (userId, event, payload) => safeEmit(ROOMS.user(userId), event, payload);

export function emitChatMessage({ message, senderId, recipientId }) {
  emitToBooking(message.bookingId, CHAT_EVENTS.MESSAGE, message);

  const signal = {
    bookingId: message.bookingId,
    senderId,
    preview: message.message.slice(0, 80),
    at: message.createdAt,
  };
  emitToUser(recipientId, CHAT_EVENTS.INBOX_UPDATED, signal);
  emitToUser(senderId, CHAT_EVENTS.INBOX_UPDATED, signal);
}

export function emitBookingUpdated(bookingId) {
  emitToBooking(bookingId, CHAT_EVENTS.BOOKING_UPDATED, { bookingId });
}

// My other tabs should clear their unread dot
export function emitChatRead(userId, bookingId) {
  emitToUser(userId, CHAT_EVENTS.READ, { bookingId });
}
