import { ConflictError, NotFoundError, ValidationError } from '../shared/errors.js';
import { parseId } from '../shared/ids.js';
import { parseInput } from '../shared/validation.js';
import { addSeatsSchema, eventSchema, searchSchema } from './event.schemas.js';
import type { Clock, EventData, EventRecord, EventRepository } from './event.types.js';

const NOT_FOUND = 'Event not found';

/** Lists, searches and manages events. Knows nothing about HTTP or the database. */
export class EventService {
  constructor(
    private readonly events: EventRepository,
    private readonly now: Clock,
  ) {}

  list(): Promise<EventRecord[]> {
    return this.events.list();
  }

  async search(query: unknown): Promise<EventRecord[]> {
    return this.events.search(parseInput(searchSchema, query, 'Search filters are invalid'));
  }

  async create(input: unknown): Promise<EventRecord> {
    return this.events.create(this.parseEvent(input));
  }

  async update(idParam: unknown, input: unknown): Promise<EventRecord> {
    const id = parseId(idParam, NOT_FOUND);
    const data = this.parseEvent(input);
    return found(await this.events.update(id, data));
  }

  async addSeats(idParam: unknown, input: unknown): Promise<EventRecord> {
    const id = parseId(idParam, NOT_FOUND);
    const { seats } = parseInput(addSeatsSchema, input, 'Seats are invalid');
    return found(await this.events.addSeats(id, seats));
  }

  async delete(idParam: unknown): Promise<void> {
    const id = parseId(idParam, NOT_FOUND);
    if (!(await this.events.findById(id))) throw new NotFoundError(NOT_FOUND);
    if (await this.events.hasBookings(id)) {
      throw new ConflictError('This event has bookings, so it can’t be deleted. Booking history is kept.');
    }
    if (!(await this.events.delete(id))) throw new NotFoundError(NOT_FOUND);
  }

  private parseEvent(input: unknown): EventData {
    const data = parseInput(eventSchema, input, 'Event details are invalid');
    if (data.startsAt <= this.now()) {
      throw new ValidationError('Event details are invalid', [{ field: 'startsAt', message: 'Choose a time in the future' }]);
    }
    return data;
  }
}

function found(event: EventRecord | null): EventRecord {
  if (!event) throw new NotFoundError(NOT_FOUND);
  return event;
}
