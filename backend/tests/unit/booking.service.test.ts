import { beforeEach, describe, expect, it } from 'vitest';
import { BookingService } from '../../src/bookings/booking.service.js';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../../src/shared/errors.js';
import type { EventRecord } from '../../src/events/event.types.js';
import { InMemoryStore } from '../support/fakes.js';

const NOW = new Date('2027-01-01T00:00:00Z');
const ASHA = 1;
const RAVI = 2;

describe('BookingService', () => {
  let store: InMemoryStore;
  let now: Date;
  let service: BookingService;
  let event: EventRecord;

  beforeEach(() => {
    store = new InMemoryStore();
    now = NOW;
    service = new BookingService(store.eventRepo, store.bookingRepo, () => now);
    event = store.addEvent({ priceCents: 150_000, seatsAvailable: 5, startsAt: new Date('2027-03-01T14:30:00Z') });
  });

  describe('book', () => {
    it('records the user, event, tickets, total, time and a confirmed status', async () => {
      const booking = await service.book(ASHA, String(event.id), { tickets: 2 });

      expect(booking).toMatchObject({
        userId: ASHA,
        tickets: 2,
        unitPriceCents: 150_000,
        totalPriceCents: 300_000,
        status: 'CONFIRMED',
        bookedAt: NOW,
        cancelledAt: null,
        event: { id: event.id, name: event.name },
      });
    });

    it('takes the booked tickets off sale', async () => {
      await service.book(ASHA, String(event.id), { tickets: 2 });

      expect(store.events[0]?.seatsAvailable).toBe(3);
    });

    it('can book every seat that is left', async () => {
      await service.book(ASHA, String(event.id), { tickets: 5 });

      expect(store.events[0]?.seatsAvailable).toBe(0);
    });

    it('charges the price at the time of booking, even if the price changes later', async () => {
      const booking = await service.book(ASHA, String(event.id), { tickets: 1 });
      store.events[0]!.priceCents = 999_999;

      const [mine] = await service.listMine(ASHA);
      expect(mine?.totalPriceCents).toBe(150_000);
      expect(booking.unitPriceCents).toBe(150_000);
    });

    it('refuses more tickets than the seats left', async () => {
      await expect(service.book(ASHA, String(event.id), { tickets: 6 })).rejects.toThrow('Only 5 seats are left');
      expect(store.events[0]?.seatsAvailable).toBe(5);
    });

    it('says the event is sold out when no seats are left', async () => {
      store.events[0]!.seatsAvailable = 0;

      await expect(service.book(ASHA, String(event.id), { tickets: 1 })).rejects.toThrow(ConflictError);
    });

    it.each([
      ['zero tickets', { tickets: 0 }],
      ['negative tickets', { tickets: -1 }],
      ['a fraction of a ticket', { tickets: 1.5 }],
      ['tickets sent as text', { tickets: '2' }],
      ['no ticket count', {}],
      ['no body at all', undefined],
    ])('rejects %s', async (_label, input) => {
      await expect(service.book(ASHA, String(event.id), input)).rejects.toThrow(ValidationError);
      expect(store.bookings).toHaveLength(0);
    });

    it('refuses an event that has already started', async () => {
      now = new Date('2027-03-01T14:30:00Z');

      await expect(service.book(ASHA, String(event.id), { tickets: 1 })).rejects.toThrow(ConflictError);
      expect(store.events[0]?.seatsAvailable).toBe(5);
    });

    it('answers not found for a missing event', async () => {
      await expect(service.book(ASHA, '999', { tickets: 1 })).rejects.toThrow(NotFoundError);
    });

    it('never oversells when buyers race for the last seats', async () => {
      const attempts = await Promise.allSettled(
        Array.from({ length: 4 }, (_, i) => service.book(i + 1, String(event.id), { tickets: 2 })),
      );

      expect(attempts.filter((a) => a.status === 'fulfilled')).toHaveLength(2);
      expect(store.events[0]?.seatsAvailable).toBe(1);
    });
  });

  describe('listMine', () => {
    it("returns only the user's own bookings, newest first", async () => {
      await service.book(ASHA, String(event.id), { tickets: 1 });
      await service.book(RAVI, String(event.id), { tickets: 1 });
      now = new Date('2027-01-02T00:00:00Z');
      await service.book(ASHA, String(event.id), { tickets: 2 });

      const mine = await service.listMine(ASHA);

      expect(mine.map((b) => b.tickets)).toEqual([2, 1]);
      expect(mine.every((b) => b.userId === ASHA)).toBe(true);
    });
  });

  describe('cancel', () => {
    it('cancels the booking and puts its tickets back on sale', async () => {
      const booking = await service.book(ASHA, String(event.id), { tickets: 3 });
      now = new Date('2027-01-05T00:00:00Z');

      const cancelled = await service.cancel(ASHA, String(booking.id));

      expect(cancelled).toMatchObject({ status: 'CANCELLED', cancelledAt: now });
      expect(store.events[0]?.seatsAvailable).toBe(5);
    });

    it("refuses to cancel someone else's booking", async () => {
      const booking = await service.book(ASHA, String(event.id), { tickets: 1 });

      await expect(service.cancel(RAVI, String(booking.id))).rejects.toThrow(ForbiddenError);
      expect(store.bookings[0]?.status).toBe('CONFIRMED');
    });

    it('refuses once the event has started', async () => {
      const booking = await service.book(ASHA, String(event.id), { tickets: 1 });
      now = new Date('2027-03-01T15:00:00Z');

      await expect(service.cancel(ASHA, String(booking.id))).rejects.toThrow(ConflictError);
      expect(store.events[0]?.seatsAvailable).toBe(4);
    });

    it('refuses to cancel the same booking twice', async () => {
      const booking = await service.book(ASHA, String(event.id), { tickets: 2 });
      await service.cancel(ASHA, String(booking.id));

      await expect(service.cancel(ASHA, String(booking.id))).rejects.toThrow(ConflictError);
      expect(store.events[0]?.seatsAvailable).toBe(5);
    });

    it('returns the seats only once when two cancels race', async () => {
      const booking = await service.book(ASHA, String(event.id), { tickets: 2 });

      await Promise.allSettled([service.cancel(ASHA, String(booking.id)), service.cancel(ASHA, String(booking.id))]);

      expect(store.events[0]?.seatsAvailable).toBe(5);
    });

    it.each(['999', 'abc'])('answers not found for booking id %s', async (id) => {
      await expect(service.cancel(ASHA, id)).rejects.toThrow(NotFoundError);
    });
  });
});
