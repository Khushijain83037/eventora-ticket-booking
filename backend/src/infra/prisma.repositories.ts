import { Prisma, type PrismaClient } from '@prisma/client';
import type { CreateUserData, UserRecord, UserRepository } from '../auth/auth.types.js';
import type { BookingRepository, BookingView, ReserveRequest } from '../bookings/booking.types.js';
import type { EventData, EventFilters, EventRecord, EventRepository, EventUpdate } from '../events/event.types.js';
import { ConflictError } from '../shared/errors.js';

const isError = (err: unknown, code: string) => err instanceof Prisma.PrismaClientKnownRequestError && err.code === code;
const UNIQUE = 'P2002';
const MISSING = 'P2025';
const FOREIGN_KEY = 'P2003';

export class PrismaUserRepository implements UserRepository {
  constructor(private readonly db: PrismaClient) {}

  findByEmail(email: string): Promise<UserRecord | null> {
    return this.db.user.findUnique({ where: { email } });
  }

  findById(id: number): Promise<UserRecord | null> {
    return this.db.user.findUnique({ where: { id } });
  }

  async create(data: CreateUserData): Promise<UserRecord> {
    try {
      return await this.db.user.create({ data });
    } catch (err) {
      // Two sign-ups with the same email at once: the database's unique index decides.
      if (isError(err, UNIQUE)) throw new ConflictError('An account with this email already exists');
      throw err;
    }
  }
}

const eventSelect = {
  id: true,
  code: true,
  name: true,
  venue: true,
  category: true,
  startsAt: true,
  priceCents: true,
  seatsAvailable: true,
  imageUrl: true,
} as const;

const soonestFirst = [{ startsAt: 'asc' }, { id: 'asc' }] as const satisfies Prisma.EventOrderByWithRelationInput[];

export class PrismaEventRepository implements EventRepository {
  constructor(private readonly db: PrismaClient) {}

  list(): Promise<EventRecord[]> {
    return this.db.event.findMany({ select: eventSelect, orderBy: [...soonestFirst] });
  }

  search(f: EventFilters): Promise<EventRecord[]> {
    const where: Prisma.EventWhereInput = {
      ...(f.name && { name: { contains: f.name, mode: 'insensitive' } }),
      ...(f.venue && { venue: { contains: f.venue, mode: 'insensitive' } }),
      ...(f.category && { category: f.category }),
      ...((f.from || f.to) && { startsAt: { ...(f.from && { gte: f.from }), ...(f.to && { lte: f.to }) } }),
      ...((f.minPriceCents !== undefined || f.maxPriceCents !== undefined) && {
        priceCents: {
          ...(f.minPriceCents !== undefined && { gte: f.minPriceCents }),
          ...(f.maxPriceCents !== undefined && { lte: f.maxPriceCents }),
        },
      }),
    };
    return this.db.event.findMany({ where, select: eventSelect, orderBy: [...soonestFirst] });
  }

  findById(id: number): Promise<EventRecord | null> {
    return this.db.event.findUnique({ where: { id }, select: eventSelect });
  }

  async create(data: EventData): Promise<EventRecord> {
    try {
      return await this.db.event.create({ data, select: eventSelect });
    } catch (err) {
      if (isError(err, UNIQUE)) throw new ConflictError('Another event already uses this code');
      throw err;
    }
  }

  async update(id: number, data: EventUpdate): Promise<EventRecord | null> {
    try {
      return await this.db.event.update({ where: { id }, data, select: eventSelect });
    } catch (err) {
      if (isError(err, UNIQUE)) throw new ConflictError('Another event already uses this code');
      if (isError(err, MISSING)) return null;
      throw err;
    }
  }

  async addSeats(id: number, seats: number): Promise<EventRecord | null> {
    try {
      // An atomic increment, so it can't lose seats booked at the same moment.
      return await this.db.event.update({ where: { id }, data: { seatsAvailable: { increment: seats } }, select: eventSelect });
    } catch (err) {
      if (isError(err, MISSING)) return null;
      throw err;
    }
  }

  async hasBookings(id: number): Promise<boolean> {
    return (await this.db.booking.count({ where: { eventId: id }, take: 1 })) > 0;
  }

  async delete(id: number): Promise<boolean> {
    try {
      await this.db.event.delete({ where: { id } });
      return true;
    } catch (err) {
      if (isError(err, MISSING)) return false;
      // A booking was made between the check and the delete; the foreign key keeps it.
      if (isError(err, FOREIGN_KEY)) throw new ConflictError('This event has bookings, so it can’t be deleted.');
      throw err;
    }
  }
}

const bookingInclude = {
  event: { select: { id: true, code: true, name: true, venue: true, category: true, startsAt: true } },
} as const;

type BookingRow = Prisma.BookingGetPayload<{ include: typeof bookingInclude }>;

function toView({ eventId: _eventId, ...row }: BookingRow): BookingView {
  return row;
}

export class PrismaBookingRepository implements BookingRepository {
  constructor(private readonly db: PrismaClient) {}

  reserve({ userId, eventId, tickets, now }: ReserveRequest): Promise<BookingView | null> {
    return this.db.$transaction(async (tx) => {
      // One conditional UPDATE: Postgres locks the row, so concurrent buyers queue and can't oversell.
      const taken = await tx.event.updateMany({
        where: { id: eventId, startsAt: { gt: now }, seatsAvailable: { gte: tickets } },
        data: { seatsAvailable: { decrement: tickets } },
      });
      if (taken.count === 0) return null;

      const { priceCents } = await tx.event.findUniqueOrThrow({ where: { id: eventId }, select: { priceCents: true } });
      const booking = await tx.booking.create({
        data: { userId, eventId, tickets, unitPriceCents: priceCents, totalPriceCents: priceCents * tickets, bookedAt: now },
        include: bookingInclude,
      });
      return toView(booking);
    });
  }

  async findById(id: number): Promise<BookingView | null> {
    const row = await this.db.booking.findUnique({ where: { id }, include: bookingInclude });
    return row ? toView(row) : null;
  }

  async listByUser(userId: number): Promise<BookingView[]> {
    const rows = await this.db.booking.findMany({
      where: { userId },
      include: bookingInclude,
      orderBy: [{ bookedAt: 'desc' }, { id: 'desc' }],
    });
    return rows.map(toView);
  }

  cancel(id: number, now: Date): Promise<BookingView | null> {
    return this.db.$transaction(async (tx) => {
      // Only a confirmed booking for an event that hasn't started flips, so seats come back exactly once.
      const flipped = await tx.booking.updateMany({
        where: { id, status: 'CONFIRMED', event: { startsAt: { gt: now } } },
        data: { status: 'CANCELLED', cancelledAt: now },
      });
      if (flipped.count === 0) return null;

      const booking = await tx.booking.findUniqueOrThrow({ where: { id }, include: bookingInclude });
      await tx.event.update({ where: { id: booking.eventId }, data: { seatsAvailable: { increment: booking.tickets } } });
      return toView(booking);
    });
  }
}
