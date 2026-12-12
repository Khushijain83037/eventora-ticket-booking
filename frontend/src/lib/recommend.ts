import type { EventItem } from '../api/types';
import { getBookability } from './booking';

/** Saved upcoming events needed before suggestions say anything useful. */
const MIN_SAVED = 2;

/**
 * Bookable events in the categories of the visitor's saved events, soonest
 * first, leaving out what is already saved. Empty until there is enough to go on.
 */
export function recommend(all: EventItem[], savedIds: number[], now: Date, limit: number): EventItem[] {
  const saved = all.filter((e) => savedIds.includes(e.id) && new Date(e.startsAt) > now);
  if (saved.length < MIN_SAVED) return [];
  const liked = new Set(saved.map((e) => e.category));
  return all
    .filter((e) => liked.has(e.category) && !savedIds.includes(e.id) && getBookability(e, now).canBook)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
    .slice(0, limit);
}
