import type { Booking, EventItem } from '../api/types';
import { getBookability } from './booking';

/** The city part of a venue such as "Lamakaan, Hyderabad". */
const cityOf = (venue: string) => venue.split(',').at(-1)!.trim().toLowerCase();

/**
 * Bookable events related to `event`: same category first, then same city,
 * each group soonest first. Unrelated events are left out.
 */
export function similarEvents(event: EventItem, all: EventItem[], now: Date, limit: number): EventItem[] {
  const city = cityOf(event.venue);
  const rank = (e: EventItem) => (e.category === event.category ? 0 : cityOf(e.venue) === city ? 1 : 2);
  return all
    .filter((e) => e.id !== event.id && getBookability(e, now).canBook && rank(e) < 2)
    .sort((a, b) => rank(a) - rank(b) || a.startsAt.localeCompare(b.startsAt))
    .slice(0, limit);
}

export function directionsUrl(venue: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venue)}`;
}

export type BookingState = 'upcoming' | 'completed' | 'cancelled';

export function bookingState(booking: Booking, now: Date): BookingState {
  if (booking.status === 'CANCELLED') return 'cancelled';
  return new Date(booking.event.startsAt) > now ? 'upcoming' : 'completed';
}
