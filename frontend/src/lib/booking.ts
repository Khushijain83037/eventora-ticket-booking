/**
 * Booking rules the UI uses to decide what to offer. The API enforces the
 * same rules; these only stop people from trying actions that will fail.
 */
import type { Booking, EventItem } from '../api/types';

export type BookabilityReason = 'available' | 'sold-out' | 'started';

export interface Bookability {
  canBook: boolean;
  reason: BookabilityReason;
}

const hasStarted = (startsAt: string, now: Date) => new Date(startsAt).getTime() <= now.getTime();

export function getBookability(event: Pick<EventItem, 'startsAt' | 'seatsAvailable'>, now: Date): Bookability {
  if (hasStarted(event.startsAt, now)) return { canBook: false, reason: 'started' };
  if (event.seatsAvailable <= 0) return { canBook: false, reason: 'sold-out' };
  return { canBook: true, reason: 'available' };
}

export type TicketValidation = { ok: true; tickets: number } | { ok: false; message: string };

export function validateTickets(input: string | number, seatsAvailable: number): TicketValidation {
  const raw = String(input).trim();
  if (raw === '') return { ok: false, message: 'Enter how many tickets you want' };
  // Only plain digits, optionally negative: rejects "2.5", "2abc" and "1e2", which Number() or parseInt would accept.
  if (!/^-?\d+$/.test(raw)) return { ok: false, message: 'Tickets must be a whole number' };

  const tickets = Number(raw);
  if (tickets < 1) return { ok: false, message: 'Book at least 1 ticket' };
  if (tickets > seatsAvailable) {
    return { ok: false, message: seatsAvailable === 1 ? 'Only 1 seat is left' : `Only ${seatsAvailable} seats are left` };
  }
  return { ok: true, tickets };
}

export function canCancel(booking: Booking, now: Date): boolean {
  return booking.status === 'CONFIRMED' && !hasStarted(booking.event.startsAt, now);
}

/** Short seat count for listings; small numbers are phrased to signal urgency. */
export function seatsLabel(seats: number): string {
  if (seats <= 0) return 'Sold out';
  if (seats === 1) return 'Last seat';
  if (seats <= 10) return `${seats} left`;
  return `${seats} seats`;
}
