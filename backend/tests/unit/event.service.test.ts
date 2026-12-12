import { beforeEach, describe, expect, it } from 'vitest';
import { EventService } from '../../src/events/event.service.js';
import { ConflictError, NotFoundError, ValidationError } from '../../src/shared/errors.js';
import { InMemoryStore } from '../support/fakes.js';

const NOW = new Date('2027-01-01T00:00:00Z');

describe('EventService', () => {
  let store: InMemoryStore;
  let service: EventService;

  const valid = {
    code: ' arijit-mum-27 ',
    name: '  Arijit Singh Live ',
    venue: 'NSCI Dome, Mumbai',
    category: 'CONCERT',
    startsAt: '2027-03-01T14:30:00.000Z',
    priceCents: 150_000,
    seatsAvailable: 500,
    imageUrl: null,
  };

  beforeEach(() => {
    store = new InMemoryStore();
    service = new EventService(store.eventRepo, () => NOW);
  });

  describe('create', () => {
    it('stores the event with a trimmed, upper-case code and trimmed text', async () => {
      const event = await service.create(valid);

      expect(event).toMatchObject({ id: 1, code: 'ARIJIT-MUM-27', name: 'Arijit Singh Live', seatsAvailable: 500 });
      expect(event.startsAt).toEqual(new Date('2027-03-01T14:30:00.000Z'));
    });

    it('accepts an https image or a bundled /images/ photo', async () => {
      const a = await service.create({ ...valid, imageUrl: 'https://cdn.example.com/poster.jpg' });
      const b = await service.create({ ...valid, code: 'OTHER-1', imageUrl: '/images/concert-1.webp' });

      expect(a.imageUrl).toBe('https://cdn.example.com/poster.jpg');
      expect(b.imageUrl).toBe('/images/concert-1.webp');
    });

    it('rejects a code that another event already uses, whatever its case', async () => {
      await service.create(valid);

      await expect(service.create({ ...valid, code: 'Arijit-Mum-27' })).rejects.toThrow(ConflictError);
    });

    it.each([
      ['a missing code', { code: undefined }],
      ['a code with spaces', { code: 'AB CD' }],
      ['a code shorter than 3 characters', { code: 'AB' }],
      ['a blank name', { name: '   ' }],
      ['a blank venue', { venue: '' }],
      ['an unknown category', { category: 'OPERA' }],
      ['a date that is not a date', { startsAt: 'next friday' }],
      ['a start time in the past', { startsAt: '2026-12-31T23:59:00.000Z' }],
      ['a negative price', { priceCents: -1 }],
      ['a fractional price in cents', { priceCents: 10.5 }],
      ['a price sent as text', { priceCents: '1500' }],
      ['negative seats', { seatsAvailable: -5 }],
      ['fractional seats', { seatsAvailable: 2.5 }],
      ['a javascript: image link', { imageUrl: 'javascript:alert(1)' }],
      ['a plain http image link', { imageUrl: 'http://example.com/a.jpg' }],
    ])('rejects %s', async (_label, change) => {
      await expect(service.create({ ...valid, ...change })).rejects.toThrow(ValidationError);
      expect(store.events).toHaveLength(0);
    });

    it('ignores an id sent in the body', async () => {
      const event = await service.create({ ...valid, id: 99 });

      expect(event.id).toBe(1);
    });
  });

  describe('list and search', () => {
    beforeEach(() => {
      store.addEvent({ code: 'A', name: 'Sunburn Goa', venue: 'Vagator, Goa', category: 'FESTIVAL', priceCents: 400_000, startsAt: new Date('2027-12-28T10:00:00Z') });
      store.addEvent({ code: 'B', name: 'Zakir Khan', venue: 'Siri Fort, Delhi', category: 'COMEDY', priceCents: 99_900, startsAt: new Date('2027-02-10T14:00:00Z') });
      store.addEvent({ code: 'C', name: 'Sunburn Arena', venue: 'Mahalaxmi, Mumbai', category: 'FESTIVAL', priceCents: 250_000, startsAt: new Date('2027-05-01T12:00:00Z') });
    });

    it('lists every event, soonest first', async () => {
      const events = await service.list();

      expect(events.map((e) => e.code)).toEqual(['B', 'C', 'A']);
    });

    it('finds events by part of the name, ignoring case', async () => {
      const events = await service.search({ name: 'sunburn' });

      expect(events.map((e) => e.code)).toEqual(['C', 'A']);
    });

    it('combines venue, category, date range and price range', async () => {
      const events = await service.search({
        venue: 'mumbai',
        category: 'FESTIVAL',
        from: '2027-04-01T00:00:00.000Z',
        to: '2027-06-01T00:00:00.000Z',
        minPriceCents: '200000',
        maxPriceCents: '300000',
      });

      expect(events.map((e) => e.code)).toEqual(['C']);
    });

    it.each([
      ['an unknown category', { category: 'OPERA' }],
      ['a date that is not a date', { from: 'soon' }],
      ['a negative price', { minPriceCents: '-1' }],
      ['a minimum price above the maximum', { minPriceCents: '500', maxPriceCents: '100' }],
      ['a start date after the end date', { from: '2027-06-01T00:00:00Z', to: '2027-01-01T00:00:00Z' }],
    ])('rejects %s', async (_label, query) => {
      await expect(service.search(query)).rejects.toThrow(ValidationError);
    });
  });

  describe('update', () => {
    it('replaces the details of an event', async () => {
      const created = await service.create(valid);

      const updated = await service.update(String(created.id), { ...valid, name: 'Arijit Singh: Encore', priceCents: 175_000 });

      expect(updated).toMatchObject({ id: created.id, name: 'Arijit Singh: Encore', priceCents: 175_000 });
    });

    it('lets an event keep its own code', async () => {
      const created = await service.create(valid);

      await expect(service.update(String(created.id), valid)).resolves.toMatchObject({ code: 'ARIJIT-MUM-27' });
    });

    it("rejects another event's code", async () => {
      await service.create(valid);
      const other = await service.create({ ...valid, code: 'OTHER-1' });

      await expect(service.update(String(other.id), valid)).rejects.toThrow(ConflictError);
    });

    it.each(['999', 'abc', '0', '-1', '1.5'])('answers not found for event id %s', async (id) => {
      await service.create(valid);

      await expect(service.update(id, valid)).rejects.toThrow(NotFoundError);
    });

    it('leaves the seat count alone, so bookings made while the form was open are not undone', async () => {
      const created = await service.create(valid);
      await store.bookingRepo.reserve({ userId: 1, eventId: created.id, tickets: 2, now: NOW });

      const updated = await service.update(String(created.id), { ...valid, name: 'Renamed', seatsAvailable: 500 });

      expect(updated.seatsAvailable).toBe(498);
    });

    it('validates the new details', async () => {
      const created = await service.create(valid);

      await expect(service.update(String(created.id), { ...valid, priceCents: -1 })).rejects.toThrow(ValidationError);
    });
  });

  describe('addSeats', () => {
    it('adds seats to the ones still on sale', async () => {
      const event = store.addEvent({ seatsAvailable: 3 });

      const updated = await service.addSeats(String(event.id), { seats: 50 });

      expect(updated.seatsAvailable).toBe(53);
    });

    it.each([
      ['zero', { seats: 0 }],
      ['a negative number', { seats: -10 }],
      ['a fraction', { seats: 1.5 }],
      ['text', { seats: '10' }],
      ['nothing', {}],
    ])('rejects %s', async (_label, input) => {
      const event = store.addEvent({ seatsAvailable: 3 });

      await expect(service.addSeats(String(event.id), input)).rejects.toThrow(ValidationError);
      expect(store.events[0]?.seatsAvailable).toBe(3);
    });

    it('answers not found for a missing event', async () => {
      await expect(service.addSeats('42', { seats: 5 })).rejects.toThrow(NotFoundError);
    });
  });

  describe('delete', () => {
    it('removes an event nobody has booked', async () => {
      const event = store.addEvent();

      await service.delete(String(event.id));

      expect(store.events).toHaveLength(0);
    });

    it('keeps an event that has bookings, so booking history is not lost', async () => {
      const event = store.addEvent();
      await store.bookingRepo.reserve({ userId: 1, eventId: event.id, tickets: 1, now: NOW });

      await expect(service.delete(String(event.id))).rejects.toThrow(ConflictError);
      expect(store.events).toHaveLength(1);
    });

    it('answers not found for a missing event', async () => {
      await expect(service.delete('42')).rejects.toThrow(NotFoundError);
    });
  });
});
