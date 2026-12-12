import type { Category, EventItem } from '../api/types';
import { getBookability } from './booking';

export type EventStatus = 'on-sale' | 'sold-out' | 'started';

export function eventStatus(event: EventItem, now: Date): EventStatus {
  const { canBook, reason } = getBookability(event, now);
  return canBook ? 'on-sale' : reason === 'started' ? 'started' : 'sold-out';
}

/** Figures the admin page can work out from the event list alone. */
export function adminStats(events: EventItem[], now: Date) {
  const upcoming = events.filter((e) => new Date(e.startsAt) > now);
  return {
    total: events.length,
    upcoming: upcoming.length,
    seatsOnSale: upcoming.reduce((sum, e) => sum + e.seatsAvailable, 0),
  };
}

export function filterEvents(events: EventItem[], { query = '', category }: { query?: string; category?: Category }): EventItem[] {
  const q = query.trim().toLowerCase();
  return events.filter(
    (e) =>
      (!category || e.category === category) &&
      (!q || [e.name, e.code, e.venue].some((field) => field.toLowerCase().includes(q))),
  );
}

export function paginate<T>(items: T[], page: number, size: number) {
  const pageCount = Math.max(1, Math.ceil(items.length / size));
  const current = Math.min(pageCount, Math.max(1, page));
  return { items: items.slice((current - 1) * size, current * size), page: current, pageCount };
}
