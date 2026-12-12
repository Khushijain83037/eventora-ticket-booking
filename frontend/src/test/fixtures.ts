import type { Booking, EventItem } from '../api/types';

export const makeEvent = (overrides: Partial<EventItem> = {}): EventItem => ({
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

export const makeBooking = (overrides: Partial<Booking> = {}): Booking => ({
  id: 7,
  tickets: 2,
  unitPriceCents: 150000,
  totalPriceCents: 300000,
  status: 'CONFIRMED',
  bookedAt: '2026-12-10T09:00:00Z',
  cancelledAt: null,
  event: { id: 1, code: 'ROCK26', name: 'Indie Night', venue: 'Blue Frog, Mumbai', category: 'CONCERT', startsAt: '2026-12-20T14:00:00Z' },
  ...overrides,
});
