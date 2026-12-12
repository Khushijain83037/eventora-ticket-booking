import type { Category } from '../api/types';

export const CATEGORIES: { value: Category; label: string }[] = [
  { value: 'CONCERT', label: 'Concert' },
  { value: 'CONFERENCE', label: 'Conference' },
  { value: 'SPORTS', label: 'Sports' },
  { value: 'THEATRE', label: 'Theatre' },
];

export const categoryLabel = (c: Category) => CATEGORIES.find((x) => x.value === c)?.label ?? c;

/** Booking reference as printed on the ticket stub. */
export const bookingRef = (id: number) => `EV-${String(id).padStart(6, '0')}`;
