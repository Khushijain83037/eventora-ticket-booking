import { describe, expect, it } from 'vitest';
import type { Booking, EventItem } from '../api/types';
import { canCancel, getBookability, seatsLabel, validateTickets } from './booking';

const now = new Date('2026-12-15T12:00:00Z');

const event = (overrides: Partial<EventItem> = {}): EventItem => ({
  id: 1,
  code: 'ROCK26',
  name: 'Indie Night',
  venue: 'Blue Frog, Mumbai',
  category: 'CONCERT',
  startsAt: '2026-12-20T14:00:00Z',
  priceCents: 150000,
  seatsAvailable: 40,
  imageUrl: null,
  ...overrides,
});

const booking = (overrides: Partial<Booking> = {}): Booking => ({
  id: 7,
  tickets: 2,
  unitPriceCents: 150000,
  totalPriceCents: 300000,
  status: 'CONFIRMED',
  bookedAt: '2026-12-10T09:00:00Z',
  cancelledAt: null,
  event: event(),
  ...overrides,
});

describe('getBookability', () => {
  it('allows booking a future event with seats left', () => {
    expect(getBookability(event(), now)).toEqual({ canBook: true, reason: 'available' });
  });

  it('blocks a sold-out event', () => {
    expect(getBookability(event({ seatsAvailable: 0 }), now)).toEqual({ canBook: false, reason: 'sold-out' });
  });

  it('blocks an event that has started', () => {
    expect(getBookability(event({ startsAt: '2026-12-15T11:59:00Z' }), now)).toEqual({
      canBook: false,
      reason: 'started',
    });
  });

  it('treats the exact start time as started', () => {
    expect(getBookability(event({ startsAt: now.toISOString() }), now).reason).toBe('started');
  });

  it('reports started before sold out when both apply', () => {
    expect(getBookability(event({ startsAt: '2026-12-01T10:00:00Z', seatsAvailable: 0 }), now).reason).toBe(
      'started',
    );
  });
});

describe('validateTickets', () => {
  it.each([
    ['1', 1],
    ['4', 4],
    [' 40 ', 40],
    [3, 3],
  ])('accepts %j', (input, expected) => {
    expect(validateTickets(input, 40)).toEqual({ ok: true, tickets: expected });
  });

  it.each([
    ['', 'Enter how many tickets you want'],
    ['0', 'Book at least 1 ticket'],
    ['-2', 'Book at least 1 ticket'],
    ['2.5', 'Tickets must be a whole number'],
    ['2abc', 'Tickets must be a whole number'],
    ['1e2', 'Tickets must be a whole number'],
    ['41', 'Only 40 seats are left'],
  ])('rejects %j', (input, message) => {
    expect(validateTickets(input, 40)).toEqual({ ok: false, message });
  });

  it('uses the singular when one seat is left', () => {
    expect(validateTickets('2', 1)).toEqual({ ok: false, message: 'Only 1 seat is left' });
  });
});

describe('canCancel', () => {
  it('allows cancelling a confirmed booking before the event', () => {
    expect(canCancel(booking(), now)).toBe(true);
  });

  it('refuses a booking that is already cancelled', () => {
    expect(canCancel(booking({ status: 'CANCELLED', cancelledAt: '2026-12-11T09:00:00Z' }), now)).toBe(false);
  });

  it('refuses once the event has started', () => {
    expect(canCancel(booking({ event: event({ startsAt: '2026-12-15T12:00:00Z' }) }), now)).toBe(false);
  });
});

describe('seatsLabel', () => {
  it.each([
    [0, 'Sold out'],
    [1, 'Last seat'],
    [8, '8 left'],
    [10, '10 left'],
    [11, '11 seats'],
    [240, '240 seats'],
  ])('labels %i seats as %j', (seats, label) => {
    expect(seatsLabel(seats)).toBe(label);
  });
});
