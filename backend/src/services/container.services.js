import {
  eq,
  and,
  or,
  gt,
  gte,
  lte,
  isNull,
  asc,
  desc,
  count,
  sql,
  inArray,
  arrayContains,
} from 'drizzle-orm';
import { db } from '../db/index.js';
import { containers, lspProfile, bookings, terminals } from '../db/schema.js';
import { ApiError } from '../utils/api-error.js';
import { cbmFromFeet } from '../utils/constants.js';

const LSP_ONLY_FIELDS = [
  'departureAt',
  'cutoffAt',
  'minCbmRequired',
  'pricePerCbm',
  'categoriesAllowed',
];

const bookingsCount = sql`(select count(*)::int from ${bookings} where ${bookings.containerId} = ${containers.id})`;

const publicColumns = {
  id: containers.id,
  originTerminal: containers.originTerminal,
  destinationTerminal: containers.destinationTerminal,
  containerType: containers.containerType,
  departureAt: containers.departureAt,
  cutoffAt: containers.cutoffAt,
  availableCbm: containers.availableCbm,
  availableWeightKg: containers.availableWeightKg,
  minCbmRequired: containers.minCbmRequired,
  pricePerCbm: containers.pricePerCbm,
  categoriesAllowed: containers.categoriesAllowed,
  lspCompanyName: lspProfile.companyName,
};

const bookableCondition = () => {
  return and(
    eq(containers.isActive, true),
    gt(containers.cutoffAt, new Date()),
    gt(containers.availableCbm, 0),
    or(isNull(containers.minCbmRequired), gte(containers.availableCbm, containers.minCbmRequired)),
    eq(lspProfile.approvalStatus, 'APPROVED'),
  );
};

const withDisplayState = (c) => {
  let displayStatus = 'OPEN';
  if (c.status === 'INACTIVE') displayStatus = 'INACTIVE';
  else if (c.cutoffAt <= new Date()) displayStatus = 'DEPARTED';
  else if (c.availableCbm <= 0 || (c.minCbmRequired && c.availableCbm < c.minCbmRequired))
    displayStatus = 'FULL';
  return { ...c, displayStatus };
};

export async function createContainer(lspId, input) {
  const [lsp] = await db
    .select({ approvalStatus: lspProfile.approvalStatus })
    .from(lspProfile)
    .where(eq(lspProfile.userId, lspId))
    .limit(1);

  if (!lsp) {
    const err = new Error('LSP profile not found');
    err.status = 404;
    throw err;
  }
  if (lsp.approvalStatus !== 'APPROVED') {
    const err = new Error('Your account is not approved yet');
    err.status = 403;
    throw err;
  }

  const found = await db
    .select({ name: terminals.name })
    .from(terminals)
    .where(inArray(terminals.name, [input.originTerminal, input.destinationTerminal]));

  if (found.length !== 2) {
    throw new ApiError(400, 'Choose origin and destination from the terminal list');
  }

  if (input.originTerminal === input.destinationTerminal) {
    throw new ApiError(400, 'Orifing and Destination must be Different');
  }

  const [created] = await db
    .insert(containers)
    .values({
      lspId,
      originTerminal: input.originTerminal,
      destinationTerminal: input.destinationTerminal,
      containerType: input.containerType,

      departureAt: input.departureAt,
      cutoffAt: input.cutoffAt,

      containerLength: input.containerLength,
      containerWidth: input.containerWidth,
      containerHeight: input.containerHeight,

      totalCbm: input.totalCbm,
      availableCbm: input.totalCbm,
      totalWeightKg: input.totalWeightKg,
      availableWeightKg: input.totalWeightKg,
      minCbmRequired: input.minCbmRequired,

      pricePerCbm: String(input.pricePerCbm),

      categoriesAllowed: input.categoriesAllowed,
      isActive: input.isActive ?? true,
    })
    .returning();

  return created;
}

export async function updateContainer(user, containerId, input) {
  const [container] = await db
    .select()
    .from(containers)
    .where(eq(containers.id, containerId))
    .limit(1);

  if (!container) throw new ApiError(404, 'Container not found');

  if (user.role === 'LSP') {
    if (container.lspId !== user.id) {
      throw new ApiError(403, 'You can only edit your own containers');
    }
  } else if (user.role === 'ADMIN') {
    const touchesLspFields = LSP_ONLY_FIELDS.some((f) => input[f] !== undefined);
    if (touchesLspFields) {
      throw new ApiError(403, 'Admin can only change the active status');
    }
  }

  const departureAt = input.departureAt ?? container.departureAt;
  const cutoffAt = input.cutoffAt ?? container.cutoffAt;

  if (input.departureAt || input.cutoffAt) {
    if (cutoffAt >= departureAt) {
      throw new ApiError(400, 'Cut-off must be before departure');
    }
  }
  if (input.departureAt && input.departureAt <= new Date()) {
    throw new ApiError(400, 'Departure must be in the future');
  }
  if (input.minCbmRequired !== undefined && input.minCbmRequired > container.totalCbm) {
    throw new ApiError(400, 'Minimum CBM cannot be more than total CBM');
  }

  const changes = {};
  if (input.departureAt !== undefined) changes.departureAt = input.departureAt;
  if (input.cutoffAt !== undefined) changes.cutoffAt = input.cutoffAt;
  if (input.minCbmRequired !== undefined) changes.minCbmRequired = input.minCbmRequired;
  if (input.pricePerCbm !== undefined) changes.pricePerCbm = String(input.pricePerCbm);
  if (input.categoriesAllowed !== undefined) changes.categoriesAllowed = input.categoriesAllowed;
  if (input.isActive !== undefined) changes.isActive = input.isActive;

  const [updated] = await db
    .update(containers)
    .set(changes)
    .where(eq(containers.id, containerId))
    .returning();

  return updated;
}

export async function deleteContainer(user, containerId) {
  const [container] = await db
    .select({ id: containers.id, lspId: containers.lspId })
    .from(containers)
    .where(eq(containers.id, containerId))
    .limit(1);

  if (!container) throw new ApiError(404, 'Container not found');

  if (container.lspId !== user.id) {
    throw new ApiError(403, 'You can only delete your own containers');
  }

  const [{ total }] = await db
    .select({ total: count() })
    .from(bookings)
    .where(eq(bookings.containerId, containerId));

  if (total > 0) {
    throw new ApiError(
      409,
      'This container has bookings and cannot be deleted. Deactivate it instead.',
    );
  }

  try {
    await db.delete(containers).where(eq(containers.id, containerId));
  } catch (err) {
    if ((err.code ?? err.cause?.code) === '23503') {
      throw new ApiError(
        409,
        'This container has bookings and cannot be deleted. Deactivate it instead.',
      );
    }
    throw err;
  }
}

export async function getMyContainers(lspId, { page, limit, tab }) {
  const now = new Date();
  const conditions = [eq(containers.lspId, lspId)];

  if (tab === 'active')
    conditions.push((eq(containers.isActive, true), gt(containers.departureAt, now)));
  if (tab === 'inactive') conditions.push((containers.departureAt, now));
  if (tab === 'departed')
    conditions.push(eq(containers.isActive, false), gt(containers.departureAt, now));

  const where = and(...conditions);

  const [items, [{ total }]] = await Promise.all([
    db
      .select({
        id: containers.id,
        originTerminal: containers.originTerminal,
        destinationTerminal: containers.destinationTerminal,
        containerType: containers.containerType,
        departureAt: containers.departureAt,
        cutoffAt: containers.cutoffAt,
        availableCbm: containers.availableCbm,
        totalCbm: containers.totalCbm,
        pricePerCbm: containers.pricePerCbm,
        isActive: containers.isActive,
        bookingsCount,
      })
      .from(containers)
      .where(where)
      .orderBy(desc(containers.createdAt))
      .limit(limit)
      .offset((page - 1) * limit),
    db.select({ total: count() }).from(containers).where(where),
  ]);

  return { items: items.map(withDisplayState), page, limit, total };
}

export async function getContainerById(user, containerId) {
  if (user.role === 'SHIPPER') {
    const [row] = await db
      .select({
        id: containers.id,
        lspId: containers.lspId,
        originTerminal: containers.originTerminal,
        destinationTerminal: containers.destinationTerminal,
        containerType: containers.containerType,
        departureAt: containers.departureAt,
        cutoffAt: containers.cutoffAt,
        availableCbm: containers.availableCbm,
        pricePerCbm: containers.pricePerCbm,
        isActive: containers.isActive,
        lspCompanyName: lspProfile.companyName,
        containerLength: containers.containerLength,
        containerWidth: containers.containerWidth,
        containerHeight: containers.containerHeight,
        totalCbm: containers.totalCbm,
      })
      .from(containers)
      .innerJoin(lspProfile, eq(containers.lspId, lspProfile.userId))
      .where(and(eq(containers.id, containerId), bookableCondition()))
      .limit(1);

    if (!row) throw new ApiError(404, 'Container not found');
    return row;
  }

  // LSP and ADMIN get the full record
  const [row] = await db
    .select({
      id: containers.id,
      lspId: containers.lspId,
      originTerminal: containers.originTerminal,
      destinationTerminal: containers.destinationTerminal,
      containerType: containers.containerType,
      departureAt: containers.departureAt,
      cutoffAt: containers.cutoffAt,
      availableCbm: containers.availableCbm,
      totalCbm: containers.totalCbm,
      pricePerCbm: containers.pricePerCbm,
      isActive: containers.isActive,
      lspCompanyName: lspProfile.companyName,
      bookingsCount,
    })
    .from(containers)
    .innerJoin(lspProfile, eq(containers.lspId, lspProfile.userId))
    .where(eq(containers.id, containerId))
    .limit(1);

  if (!row) throw new ApiError(404, 'Container not found');
  if (user.role === 'LSP' && row.lspId !== user.id) {
    throw new ApiError(403, 'You can only view your own containers');
  }

  return { ...withDisplayState(row), hasBookings: row.bookingsCount > 0 };
}

export async function listBookableContainers({
  page,
  limit,
  origin,
  destination,
  readyBy,
  category,
  length,
  width,
  height,
  weight,
}) {
  const neededCbm = cbmFromFeet(length, width, height);

  const where = and(
    bookableCondition(),

    eq(containers.originTerminal, origin),
    eq(containers.destinationTerminal, destination),

    gte(containers.cutoffAt, readyBy), // cut-off on or after ready-by
    arrayContains(containers.categoriesAllowed, [category]),

    // space: enough free room, and not below the container's minimum
    gte(containers.availableCbm, neededCbm),
    or(isNull(containers.minCbmRequired), lte(containers.minCbmRequired, neededCbm)),

    // weight
    gte(containers.availableWeightKg, weight),

    // physical fit
    gte(containers.containerLength, length),
    gte(containers.containerWidth, width),
    gte(containers.containerHeight, height),
  );

  const from = (q) =>
    q.from(containers).innerJoin(lspProfile, eq(containers.lspId, lspProfile.userId));

  const [items, [{ total }]] = await Promise.all([
    from(db.select({ ...publicColumns, neededCbm: sql`${neededCbm}`.mapWith(Number) }))
      .where(where)
      .orderBy(asc(containers.departureAt))
      .limit(limit)
      .offset((page - 1) * limit),
    from(db.select({ total: count() })).where(where),
  ]);

  return { items, page, limit, total, neededCbm };
}

// ---------- Shipper search ----------
// export async function searchContainers(q) {
//   const conditions = [
//     eq(containers.isActive, true),
//     gt(containers.cutoffAt, new Date()),          // cut-off not passed
//     gt(containers.availableCbm, 0),               // not full
//     eq(lspProfile.approvalStatus, "APPROVED"),    // LSP still in good standing
//   ];

//   if (q.origin) conditions.push(ilike(containers.originTerminal, `%${q.origin}%`));
//   if (q.destination) conditions.push(ilike(containers.destinationTerminal, `%${q.destination}%`));
//   if (q.departFrom) conditions.push(gte(containers.departureAt, q.departFrom));
//   if (q.departTo) conditions.push(lte(containers.departureAt, q.departTo));
//   if (q.maxPrice) conditions.push(lte(containers.pricePerCbm, String(q.maxPrice)));
//   if (q.weightKg) conditions.push(gte(containers.availableWeightKg, q.weightKg));

//   if (q.cbm) {
//     conditions.push(gte(containers.availableCbm, q.cbm));
//     // hide containers whose minimum booking is bigger than what the shipper needs
//     conditions.push(
//       or(isNull(containers.minCbmRequired), lte(containers.minCbmRequired, q.cbm))
//     );
//   }

//   const where = and(...conditions);
//   const offset = (q.page - 1) * q.limit;

//   const items = await db
//     .select({
//       id: containers.id,
//       originTerminal: containers.originTerminal,
//       destinationTerminal: containers.destinationTerminal,
//       containerType: containers.containerType,
//       departureAt: containers.departureAt,
//       cutoffAt: containers.cutoffAt,
//       availableCbm: containers.availableCbm,
//       totalCbm: containers.totalCbm,
//       pricePerCbm: containers.pricePerCbm,
//       minCbmRequired: containers.minCbmRequired,
//       categoriesAllowed: containers.categoriesAllowed,
//       lspCompany: lspProfile.companyName,
//     })
//     .from(containers)
//     .innerJoin(lspProfile, eq(containers.lspId, lspProfile.userId))
//     .where(where)
//     .orderBy(asc(containers.departureAt))
//     .limit(q.limit)
//     .offset(offset);

//   const [{ total }] = await db
//     .select({ total: count() })
//     .from(containers)
//     .innerJoin(lspProfile, eq(containers.lspId, lspProfile.userId))
//     .where(where);

//   return { items, page: q.page, limit: q.limit, total };
// }
