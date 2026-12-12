import { describe, expect, it } from 'vitest';
import { makeBooking, makeEvent } from '../test/fixtures';
import { bookingState, directionsUrl, similarEvents } from './eventDetails';

const now = new Date('2026-12-15T12:00:00Z');

describe('similarEvents', () => {
  const current = makeEvent({ id: 1, category: 'COMEDY', venue: 'Lamakaan, Hyderabad', startsAt: '2026-12-20T15:00:00Z' });

  it('puts the same category first, then the same city, soonest first, without the event itself', () => {
    const sameCategory = makeEvent({ id: 2, category: 'COMEDY', venue: 'Canvas Laugh Club, Mumbai', startsAt: '2026-12-22T15:00:00Z' });
    const sameCity = makeEvent({ id: 3, category: 'CONCERT', venue: 'HITEX, Hyderabad', startsAt: '2026-12-18T15:00:00Z' });
    const neither = makeEvent({ id: 4, category: 'SPORTS', venue: 'Eden Gardens, Kolkata', startsAt: '2026-12-17T15:00:00Z' });
    const result = similarEvents(current, [neither, sameCity, current, sameCategory], now, 3);
    expect(result.map((e) => e.id)).toEqual([2, 3]);
  });

  it('leaves out events that have started or sold out', () => {
    const started = makeEvent({ id: 5, category: 'COMEDY', startsAt: '2026-12-14T15:00:00Z' });
    const soldOut = makeEvent({ id: 6, category: 'COMEDY', seatsAvailable: 0, startsAt: '2026-12-25T15:00:00Z' });
    expect(similarEvents(current, [started, soldOut], now, 4)).toEqual([]);
  });

  it('returns at most the limit', () => {
    const many = [2, 3, 4, 5, 6].map((id) => makeEvent({ id, category: 'COMEDY', startsAt: `2026-12-2${id}T15:00:00Z` }));
    expect(similarEvents(current, many, now, 4)).toHaveLength(4);
  });
});

describe('directionsUrl', () => {
  it('opens a map search for the venue', () => {
    expect(directionsUrl('Lamakaan, Hyderabad')).toBe('https://www.google.com/maps/search/?api=1&query=Lamakaan%2C%20Hyderabad');
  });
});

describe('bookingState', () => {
  it('is upcoming for a confirmed booking before the event', () => {
    expect(bookingState(makeBooking(), now)).toBe('upcoming');
  });

  it('is completed for a confirmed booking once the event has started', () => {
    const b = makeBooking({ event: { ...makeBooking().event, startsAt: '2026-12-01T15:00:00Z' } });
    expect(bookingState(b, now)).toBe('completed');
  });

  it('is cancelled whatever the date', () => {
    expect(bookingState(makeBooking({ status: 'CANCELLED' }), now)).toBe('cancelled');
  });
});
