import { z } from 'zod';
import { CATEGORIES } from './event.types.js';

/** Bundled photos, or any https link. Anything else (javascript:, data:, http:) is refused. */
export function isAllowedImageUrl(url: string): boolean {
  if (/^\/images\/[\w-]+\.(webp|jpe?g|png|avif)$/i.test(url)) return true;
  try {
    return new URL(url).protocol === 'https:' && url.startsWith('https://');
  } catch {
    return false;
  }
}

const text = (label: string, max: number) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(1, { error: `${label} is required` })
    .max(max, { error: `${label} must be at most ${max} characters` });

const wholeNumber = (label: string, max: number) =>
  z
    .number({ error: `${label} must be a number` })
    .int({ error: `${label} must be a whole number` })
    .min(0, { error: `${label} can't be negative` })
    .max(max, { error: `${label} must be at most ${max}` });

const isoDate = (label: string) =>
  z.iso.datetime({ offset: true, error: `${label} must be a date and time` }).transform((value) => new Date(value));

/**
 * Event details from an admin. Unknown keys such as `id` are dropped.
 * Whether the start time is in the future is checked by the service, which owns the clock.
 */
export const eventSchema = z.object({
  code: z
    .string({ error: 'Event code is required' })
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9-]{3,20}$/, { error: 'Event code must be 3 to 20 letters, digits or hyphens' }),
  name: text('Name', 120),
  venue: text('Venue', 200),
  category: z.enum(CATEGORIES, { error: 'Choose a category' }),
  startsAt: isoDate('Start time'),
  priceCents: wholeNumber('Price', 100_000_000),
  seatsAvailable: wholeNumber('Seats', 1_000_000),
  imageUrl: z
    .string()
    .trim()
    .max(2048, { error: 'Image link is too long' })
    .transform((value) => value || null)
    .refine((value) => value === null || isAllowedImageUrl(value), { error: 'Use an https:// link to an image' })
    .nullable()
    .default(null),
});

/**
 * An edit has no seat count: saving a form opened minutes ago must not undo
 * the bookings made since. Admins add seats with add-seats instead.
 */
export const eventUpdateSchema = eventSchema.omit({ seatsAvailable: true });

export const addSeatsSchema = z.object({
  seats: z
    .number({ error: 'Seats must be a number' })
    .int({ error: 'Seats must be a whole number' })
    .min(1, { error: 'Add at least 1 seat' })
    .max(1_000_000, { error: 'Add at most 1000000 seats at a time' }),
});

/** Query strings are always text: empty values are ignored, numbers are read from digits only. */
const optionalText = z
  .string()
  .trim()
  .max(100)
  .optional()
  .transform((value) => value || undefined);

const optionalCents = (label: string) =>
  z
    .string()
    .regex(/^\d{1,9}$/, { error: `${label} must be a whole number of paise` })
    .transform(Number)
    .optional();

export const searchSchema = z
  .object({
    name: optionalText,
    venue: optionalText,
    category: z.enum(CATEGORIES, { error: 'Choose a category' }).optional(),
    from: isoDate('From').optional(),
    to: isoDate('To').optional(),
    minPriceCents: optionalCents('Minimum price'),
    maxPriceCents: optionalCents('Maximum price'),
  })
  .refine((q) => q.minPriceCents === undefined || q.maxPriceCents === undefined || q.minPriceCents <= q.maxPriceCents, {
    error: 'Minimum price must not be above the maximum',
    path: ['minPriceCents'],
  })
  .refine((q) => !q.from || !q.to || q.from <= q.to, { error: 'From must be before To', path: ['from'] });
