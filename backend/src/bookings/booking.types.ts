import type { EventRecord } from '../events/event.types.js';

export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

/** A booking as the owner sees it, with the event details it was made for. */
export interface BookingView {
  id: number;
  userId: number;
  tickets: number;
  unitPriceCents: number;
  totalPriceCents: number;
  status: BookingStatus;
  bookedAt: Date;
  cancelledAt: Date | null;
  event: Pick<EventRecord, 'id' | 'code' | 'name' | 'venue' | 'category' | 'startsAt'>;
}

export interface ReserveRequest {
  userId: number;
  eventId: number;
  tickets: number;
  now: Date;
}

export interface BookingRepository {
  /**
   * In one transaction: takes the seats only if the event has not started and
   * still has enough of them, then records the booking at the current price.
   * Returns null when that check fails, so two buyers can never oversell.
   */
  reserve(request: ReserveRequest): Promise<BookingView | null>;
  findById(id: number): Promise<BookingView | null>;
  /** The user's bookings, newest first. */
  listByUser(userId: number): Promise<BookingView[]>;
  /**
   * In one transaction: marks a confirmed booking cancelled and returns its
   * seats to sale. Returns null if it was already cancelled.
   */
  cancel(id: number, now: Date): Promise<BookingView | null>;
}
