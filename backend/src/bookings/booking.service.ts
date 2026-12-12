import { ConflictError, ForbiddenError, NotFoundError } from '../shared/errors.js';
import { parseId } from '../shared/ids.js';
import { parseInput } from '../shared/validation.js';
import type { Clock, EventRepository } from '../events/event.types.js';
import { bookSchema } from './booking.schemas.js';
import type { BookingRepository, BookingView } from './booking.types.js';

const STARTED = 'This event has already started';

/** Books, lists and cancels tickets. Knows nothing about HTTP or the database. */
export class BookingService {
  constructor(
    private readonly events: EventRepository,
    private readonly bookings: BookingRepository,
    private readonly now: Clock,
  ) {}

  async book(userId: number, eventIdParam: unknown, input: unknown): Promise<BookingView> {
    const eventId = parseId(eventIdParam, 'Event not found');
    const { tickets } = parseInput(bookSchema, input ?? {}, 'Ticket count is invalid');
    const now = this.now();

    // Checked here for a clear message; the repository checks again atomically.
    const event = await this.events.findById(eventId);
    if (!event) throw new NotFoundError('Event not found');
    if (event.startsAt <= now) throw new ConflictError(STARTED);
    if (event.seatsAvailable === 0) throw new ConflictError('This event is sold out');
    if (tickets > event.seatsAvailable) {
      throw new ConflictError(event.seatsAvailable === 1 ? 'Only 1 seat is left' : `Only ${event.seatsAvailable} seats are left`);
    }

    const booking = await this.bookings.reserve({ userId, eventId, tickets, now });
    if (!booking) throw new ConflictError('Those seats were just taken. Check how many are left and try again.');
    return booking;
  }

  listMine(userId: number): Promise<BookingView[]> {
    return this.bookings.listByUser(userId);
  }

  async cancel(userId: number, bookingIdParam: unknown): Promise<BookingView> {
    const id = parseId(bookingIdParam, 'Booking not found');
    const booking = await this.bookings.findById(id);
    if (!booking) throw new NotFoundError('Booking not found');
    if (booking.userId !== userId) throw new ForbiddenError('You can only cancel your own bookings');
    if (booking.status === 'CANCELLED') throw new ConflictError('This booking is already cancelled');

    const now = this.now();
    if (booking.event.startsAt <= now) throw new ConflictError(`${STARTED}, so the booking can’t be cancelled`);

    const cancelled = await this.bookings.cancel(id, now);
    if (!cancelled) throw new ConflictError('This booking is already cancelled');
    return cancelled;
  }
}
