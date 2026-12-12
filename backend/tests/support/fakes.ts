/**
 * Hand-written test doubles for the services' collaborators.
 * They keep unit tests fast and independent of Postgres; the Prisma
 * repositories are covered separately by integration tests against a real
 * test database.
 */
import type { CreateUserData, PasswordHasher, TokenPayload, TokenService, UserRecord, UserRepository } from '../../src/auth/auth.types.js';
import type { BookingRepository, BookingView, ReserveRequest } from '../../src/bookings/booking.types.js';
import { ConflictError } from '../../src/shared/errors.js';
import type { EventData, EventFilters, EventRecord, EventRepository } from '../../src/events/event.types.js';

export class InMemoryUserRepository implements UserRepository {
  readonly users: UserRecord[] = [];
  private nextId = 1;

  async findByEmail(email: string): Promise<UserRecord | null> {
    return this.users.find((u) => u.email === email) ?? null;
  }

  async findById(id: number): Promise<UserRecord | null> {
    return this.users.find((u) => u.id === id) ?? null;
  }

  async create(data: CreateUserData): Promise<UserRecord> {
    const user: UserRecord = { id: this.nextId++, role: 'USER', createdAt: new Date(), ...data };
    this.users.push(user);
    return user;
  }
}

/** Reversible fake so tests can assert the stored value is not the plain password. */
export class FakePasswordHasher implements PasswordHasher {
  async hash(password: string): Promise<string> {
    return `hashed:${password}`;
  }

  async verify(password: string, hash: string): Promise<boolean> {
    return hash === `hashed:${password}`;
  }
}

export class FakeTokenService implements TokenService {
  readonly signed: TokenPayload[] = [];

  sign(payload: TokenPayload): string {
    this.signed.push(payload);
    return `token-for-${payload.sub}-${payload.role}`;
  }

  verify(token: string): TokenPayload | null {
    const match = /^token-for-(\d+)-(USER|ADMIN)$/.exec(token);
    return match ? { sub: Number(match[1]), role: match[2] as TokenPayload['role'] } : null;
  }
}

/** Events and bookings share one store, as they share one database. */
export class InMemoryStore {
  readonly events: EventRecord[] = [];
  readonly bookings: (Omit<BookingView, 'event'> & { eventId: number })[] = [];
  private nextEventId = 1;
  private nextBookingId = 1;

  readonly eventRepo: EventRepository = {
    list: async () => this.sorted(this.events),
    search: async (f: EventFilters) => this.sorted(this.events.filter((e) => matches(e, f))),
    findById: async (id) => this.copy(this.events.find((e) => e.id === id)),
    create: async (data) => {
      this.assertCodeFree(data.code);
      const event = { id: this.nextEventId++, ...data };
      this.events.push(event);
      return { ...event };
    },
    update: async (id, data) => {
      const event = this.events.find((e) => e.id === id);
      if (!event) return null;
      this.assertCodeFree(data.code, id);
      Object.assign(event, data);
      return { ...event };
    },
    addSeats: async (id, seats) => {
      const event = this.events.find((e) => e.id === id);
      if (!event) return null;
      event.seatsAvailable += seats;
      return { ...event };
    },
    hasBookings: async (id) => this.bookings.some((b) => b.eventId === id),
    delete: async (id) => {
      const index = this.events.findIndex((e) => e.id === id);
      if (index === -1) return false;
      this.events.splice(index, 1);
      return true;
    },
  };

  readonly bookingRepo: BookingRepository = {
    reserve: async ({ userId, eventId, tickets, now }: ReserveRequest) => {
      const event = this.events.find((e) => e.id === eventId);
      if (!event || event.startsAt <= now || event.seatsAvailable < tickets) return null;
      event.seatsAvailable -= tickets;
      const booking = {
        id: this.nextBookingId++,
        userId,
        eventId,
        tickets,
        unitPriceCents: event.priceCents,
        totalPriceCents: event.priceCents * tickets,
        status: 'CONFIRMED' as const,
        bookedAt: now,
        cancelledAt: null,
      };
      this.bookings.push(booking);
      return this.view(booking);
    },
    findById: async (id) => {
      const booking = this.bookings.find((b) => b.id === id);
      return booking ? this.view(booking) : null;
    },
    listByUser: async (userId) =>
      this.bookings
        .filter((b) => b.userId === userId)
        .sort((a, b) => b.bookedAt.getTime() - a.bookedAt.getTime() || b.id - a.id)
        .map((b) => this.view(b)),
    cancel: async (id, now) => {
      const booking = this.bookings.find((b) => b.id === id);
      if (!booking || booking.status === 'CANCELLED') return null;
      booking.status = 'CANCELLED';
      booking.cancelledAt = now;
      const event = this.events.find((e) => e.id === booking.eventId);
      if (event) event.seatsAvailable += booking.tickets;
      return this.view(booking);
    },
  };

  addEvent(overrides: Partial<EventData> = {}): EventRecord {
    const event: EventRecord = {
      id: this.nextEventId++,
      code: `EVT-${this.nextEventId}`,
      name: 'Arijit Singh Live',
      venue: 'NSCI Dome, Mumbai',
      category: 'CONCERT',
      startsAt: new Date('2027-03-01T14:30:00Z'),
      priceCents: 150_000,
      seatsAvailable: 100,
      imageUrl: null,
      ...overrides,
    };
    this.events.push(event);
    return event;
  }

  private view(b: Omit<BookingView, 'event'> & { eventId: number }): BookingView {
    const e = this.events.find((x) => x.id === b.eventId)!;
    const { eventId: _eventId, ...rest } = b;
    return { ...rest, event: { id: e.id, code: e.code, name: e.name, venue: e.venue, category: e.category, startsAt: e.startsAt } };
  }

  private assertCodeFree(code: string, exceptId?: number) {
    if (this.events.some((e) => e.code === code && e.id !== exceptId)) {
      throw new ConflictError('Another event already uses this code');
    }
  }

  private sorted(list: EventRecord[]) {
    return [...list].sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime() || a.id - b.id).map((e) => ({ ...e }));
  }

  private copy(event: EventRecord | undefined) {
    return event ? { ...event } : null;
  }
}

function matches(e: EventRecord, f: EventFilters): boolean {
  const has = (field: string, q?: string) => !q || field.toLowerCase().includes(q.toLowerCase());
  return (
    has(e.name, f.name) &&
    has(e.venue, f.venue) &&
    (!f.category || e.category === f.category) &&
    (!f.from || e.startsAt >= f.from) &&
    (!f.to || e.startsAt <= f.to) &&
    (f.minPriceCents === undefined || e.priceCents >= f.minPriceCents) &&
    (f.maxPriceCents === undefined || e.priceCents <= f.maxPriceCents)
  );
}
