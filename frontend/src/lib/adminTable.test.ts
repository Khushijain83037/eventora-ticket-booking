import { describe, expect, it } from 'vitest';
import { makeEvent } from '../test/fixtures';
import { adminStats, eventStatus, filterEvents, paginate } from './adminTable';

const now = new Date('2026-12-15T12:00:00Z');

describe('eventStatus', () => {
  it('is on sale, sold out or started', () => {
    expect(eventStatus(makeEvent({ startsAt: '2026-12-20T10:00:00Z' }), now)).toBe('on-sale');
    expect(eventStatus(makeEvent({ startsAt: '2026-12-20T10:00:00Z', seatsAvailable: 0 }), now)).toBe('sold-out');
    expect(eventStatus(makeEvent({ startsAt: '2026-12-01T10:00:00Z', seatsAvailable: 0 }), now)).toBe('started');
  });
});

describe('adminStats', () => {
  it('counts events, upcoming events and seats still on sale', () => {
    const events = [
      makeEvent({ id: 1, startsAt: '2026-12-20T10:00:00Z', seatsAvailable: 40 }),
      makeEvent({ id: 2, startsAt: '2026-12-21T10:00:00Z', seatsAvailable: 0 }),
      makeEvent({ id: 3, startsAt: '2026-12-01T10:00:00Z', seatsAvailable: 25 }), // started: its seats can't be sold
    ];
    expect(adminStats(events, now)).toEqual({ total: 3, upcoming: 2, seatsOnSale: 40 });
  });
});

describe('filterEvents', () => {
  const events = [
    makeEvent({ id: 1, name: 'Indie Night', code: 'ROCK26', venue: 'Blue Frog, Mumbai', category: 'CONCERT' }),
    makeEvent({ id: 2, name: 'Open Mic', code: 'MIC12', venue: 'Lamakaan, Hyderabad', category: 'COMEDY' }),
  ];

  it('matches name, code or venue, ignoring case', () => {
    expect(filterEvents(events, { query: 'lamak' }).map((e) => e.id)).toEqual([2]);
    expect(filterEvents(events, { query: 'rock26' }).map((e) => e.id)).toEqual([1]);
  });

  it('filters by category, and returns everything with no filters', () => {
    expect(filterEvents(events, { category: 'CONCERT' }).map((e) => e.id)).toEqual([1]);
    expect(filterEvents(events, {})).toHaveLength(2);
  });
});

describe('paginate', () => {
  const items = Array.from({ length: 23 }, (_, i) => i + 1);

  it('returns the requested page and the page count', () => {
    expect(paginate(items, 2, 10)).toEqual({ items: [11, 12, 13, 14, 15, 16, 17, 18, 19, 20], page: 2, pageCount: 3 });
  });

  it('keeps the page in range', () => {
    expect(paginate(items, 9, 10).page).toBe(3);
    expect(paginate(items, 0, 10).page).toBe(1);
    expect(paginate([], 1, 10)).toEqual({ items: [], page: 1, pageCount: 1 });
  });
});
