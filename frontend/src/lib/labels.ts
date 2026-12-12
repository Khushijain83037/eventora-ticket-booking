import type { Category } from '../api/types';

export const CATEGORIES: { value: Category; label: string }[] = [
  { value: 'CONCERT', label: 'Music' },
  { value: 'COMEDY', label: 'Comedy' },
  { value: 'FESTIVAL', label: 'Festival' },
  { value: 'WORKSHOP', label: 'Workshop' },
  { value: 'THEATRE', label: 'Theatre' },
  { value: 'SPORTS', label: 'Sports' },
  { value: 'ART', label: 'Art & Culture' },
  { value: 'CONFERENCE', label: 'Conference' },
];

export const categoryLabel = (c: Category) => CATEGORIES.find((x) => x.value === c)?.label ?? c;

/** Booking reference as printed on the ticket stub. */
export const bookingRef = (id: number) => `EV-${String(id).padStart(6, '0')}`;
