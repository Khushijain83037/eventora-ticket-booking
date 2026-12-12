import type { Category, EventItem } from '../api/types';

/** Photos per category in /public/images (see CREDITS.md). Events have no image field, so one is chosen by id. */
const IMAGES: Record<Category, string[]> = {
  CONCERT: ['concert-1', 'concert-2', 'concert-3'],
  CONFERENCE: ['conference-1', 'conference-2'],
  SPORTS: ['sports-1', 'sports-2'],
  THEATRE: ['theatre-1', 'theatre-2'],
};

export function imageFor(event: Pick<EventItem, 'id' | 'category'>): string {
  const list = IMAGES[event.category];
  return `/images/${list[Math.abs(event.id) % list.length]}.webp`;
}

export const categoryImage = (category: Category) => `/images/${IMAGES[category][0]}.webp`;
