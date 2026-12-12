import type { Category, EventItem } from '../api/types';

/** Photos per category in /public/images (see CREDITS.md). */
const IMAGES: Record<Category, string[]> = {
  CONCERT: ['concert-1', 'concert-2', 'concert-3', 'concert-4', 'concert-5'],
  COMEDY: ['comedy-1', 'comedy-2'],
  FESTIVAL: ['festival-1', 'festival-2'],
  WORKSHOP: ['workshop-1', 'workshop-2'],
  THEATRE: ['theatre-1', 'theatre-2', 'theatre-3'],
  SPORTS: ['sports-1', 'sports-2'],
  ART: ['art-1', 'art-2'],
  CONFERENCE: ['conference-1', 'conference-2'],
};

/**
 * Event images are only shown from https URLs or our own /images/ folder, so
 * an admin-entered value can't be a javascript:, data: or plain-http URL.
 */
export function isAllowedImageUrl(url: string): boolean {
  if (/^\/images\/[\w-]+\.(webp|jpe?g|png|avif)$/i.test(url)) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && parsed.hostname.length > 0 && url.startsWith('https://');
  } catch {
    return false;
  }
}

export function categoryImage(category: Category, index = 0): string {
  const list = IMAGES[category] ?? IMAGES.CONCERT;
  return `/images/${list[Math.abs(index) % list.length]}.webp`;
}

/** The event's own image when allowed, otherwise a category photo chosen by id so it never changes. */
export function imageFor(event: Pick<EventItem, 'id' | 'category' | 'imageUrl'>): string {
  if (event.imageUrl && isAllowedImageUrl(event.imageUrl)) return event.imageUrl;
  return categoryImage(event.category, event.id);
}
