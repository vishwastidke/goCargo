import { and, count, desc, asc, eq, isNotNull, ne, sql } from 'drizzle-orm';
import { db } from '../db/index.js';
import { users, shipperProfile, lspProfile, containers, bookings } from '../db/schema.js';
import { ApiError } from '../utils/api-error.js';
import { UserRolesEnum, UserStatusEnum } from '../utils/constants.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// A pending LSP only shows up for the admin once the profile is filled in
const profileIsComplete = and(
  isNotNull(lspProfile.companyName),
  ne(lspProfile.companyName, ''),
  isNotNull(lspProfile.companyAddress),
  ne(lspProfile.companyAddress, ''),
  isNotNull(lspProfile.contact),
  ne(lspProfile.contact, ''),
);

export async function listLsps({ status, limit } = {}) {
  if (status && !Object.values(UserStatusEnum).includes(status)) {
    throw new ApiError(400, 'Invalid status filter', 'VALIDATION_ERROR');
  }

  const conditions = [];
  if (status) conditions.push(eq(lspProfile.approvalStatus, status));
  if (status === UserStatusEnum.PENDING) conditions.push(profileIsComplete);

  let query = db
    .select({
      id: lspProfile.userId,
      name: users.name,
      email: users.email,
      companyName: lspProfile.companyName,
      companyAddress: lspProfile.companyAddress,
      contact: lspProfile.contact,
      status: lspProfile.approvalStatus,
      appliedAt: users.createdAt,
    })
    .from(lspProfile)
    .innerJoin(users, eq(users.id, lspProfile.userId))
    .where(conditions.length ? and(...conditions) : undefined)
    // pending: oldest request first, everything else: newest first
    .orderBy(status === UserStatusEnum.PENDING ? asc(users.createdAt) : desc(users.createdAt));

  if (limit) query = query.limit(limit);
  return query;
}

async function decideLsp(lspId, nextStatus) {
  if (!UUID_RE.test(lspId)) {
    throw new ApiError(404, 'LSP not found', 'NOT_FOUND');
  }

  const [updated] = await db
    .update(lspProfile)
    .set({ approvalStatus: nextStatus })
    .where(and(eq(lspProfile.userId, lspId), eq(lspProfile.approvalStatus, UserStatusEnum.PENDING)))
    .returning({
      id: lspProfile.userId,
      status: lspProfile.approvalStatus,
    });

  if (updated) return updated;

  const [existing] = await db
    .select({ status: lspProfile.approvalStatus })
    .from(lspProfile)
    .where(eq(lspProfile.userId, lspId));

  if (!existing) throw new ApiError(404, 'LSP not found', 'NOT_FOUND');

  if (existing.status === nextStatus) {
    return { id: lspId, status: nextStatus };
  }

  throw new ApiError(
    409,
    "This action isn't available for the LSP's current status.",
    'INVALID_STATE',
  );
}

export const approveLsp = (lspId) => decideLsp(lspId, UserStatusEnum.APPROVED);
export const rejectLsp = (lspId) => decideLsp(lspId, UserStatusEnum.REJECTED);

/* ---------------- Read-only lists ---------------- */

export async function listShippers() {
  return db
    .select({
      id: shipperProfile.userId,
      name: users.name,
      email: users.email,
      companyName: shipperProfile.companyName,
      contact: shipperProfile.contact,
      joinedAt: users.createdAt,
      bookingsCount: count(bookings.id),
    })
    .from(shipperProfile)
    .innerJoin(users, eq(users.id, shipperProfile.userId))
    .leftJoin(bookings, eq(bookings.shipperId, shipperProfile.userId))
    .groupBy(
      shipperProfile.userId,
      users.name,
      users.email,
      shipperProfile.companyName,
      shipperProfile.contact,
      users.createdAt,
    )
    .orderBy(desc(users.createdAt));
}

export async function listContainers() {
  return db
    .select({
      id: containers.id,
      lspId: containers.lspId,
      lspCompany: lspProfile.companyName,
      originTerminal: containers.originTerminal,
      destinationTerminal: containers.destinationTerminal,
      containerType: containers.containerType,
      departureAt: containers.departureAt,
      cutoffAt: containers.cutoffAt,
      availableCbm: containers.availableCbm,
      totalCbm: containers.totalCbm,
      pricePerCbm: containers.pricePerCbm,
      isActive: containers.isActive,
      bookingsCount: count(bookings.id),
    })
    .from(containers)
    .innerJoin(lspProfile, eq(lspProfile.userId, containers.lspId))
    .leftJoin(bookings, eq(bookings.containerId, containers.id))
    .groupBy(containers.id, lspProfile.companyName)
    .orderBy(desc(containers.createdAt));
}

export async function listBookings() {
  return db
    .select({
      id: bookings.id,
      containerId: bookings.containerId,
      shipperCompany: shipperProfile.companyName,
      lspCompany: lspProfile.companyName,
      originTerminal: containers.originTerminal,
      destinationTerminal: containers.destinationTerminal,
      cutoffAt: containers.cutoffAt,
      bookedCbm: bookings.bookedCbm,
      totalAmount: bookings.totalAmount,
      status: bookings.status,
      createdAt: bookings.createdAt,
    })
    .from(bookings)
    .innerJoin(containers, eq(containers.id, bookings.containerId))
    .innerJoin(lspProfile, eq(lspProfile.userId, containers.lspId))
    .innerJoin(shipperProfile, eq(shipperProfile.userId, bookings.shipperId))
    .orderBy(desc(bookings.createdAt));
  // note: deliveryCode is deliberately not selected
}

/* ---------------- Overview ---------------- */

export async function getOverview() {
  const [[pending], [approved], [shippers], [activeContainers], [allBookings], pendingLsps] =
    await Promise.all([
      db
        .select({ value: count() })
        .from(lspProfile)
        .where(and(eq(lspProfile.approvalStatus, UserStatusEnum.PENDING), profileIsComplete)),
      db
        .select({ value: count() })
        .from(lspProfile)
        .where(eq(lspProfile.approvalStatus, UserStatusEnum.APPROVED)),
      db.select({ value: count() }).from(shipperProfile),
      db.select({ value: count() }).from(containers).where(eq(containers.isActive, true)),
      db.select({ value: count() }).from(bookings),
      listLsps({ status: UserStatusEnum.PENDING, limit: 10 }),
    ]);

  return {
    stats: {
      pendingLsps: pending.value,
      approvedLsps: approved.value,
      shippers: shippers.value,
      activeContainers: activeContainers.value,
      bookings: allBookings.value,
    },
    pendingLsps, // oldest first, max 10
  };
}
