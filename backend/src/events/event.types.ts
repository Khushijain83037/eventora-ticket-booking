/** Contracts the event service depends on; the Prisma implementation lives in src/infra. */

export const CATEGORIES = ['CONCERT', 'COMEDY', 'FESTIVAL', 'WORKSHOP', 'THEATRE', 'SPORTS', 'ART', 'CONFERENCE'] as const;
export type Category = (typeof CATEGORIES)[number];

export interface EventData {
  code: string;
  name: string;
  venue: string;
  category: Category;
  startsAt: Date;
  priceCents: number;
  seatsAvailable: number;
  imageUrl: string | null;
}

/** What an edit can change. Seats move only through bookings, cancellations and add-seats. */
export type EventUpdate = Omit<EventData, 'seatsAvailable'>;

export interface EventRecord extends EventData {
  id: number;
}

export interface EventFilters {
  name?: string;
  venue?: string;
  category?: Category;
  from?: Date;
  to?: Date;
  minPriceCents?: number;
  maxPriceCents?: number;
}

export interface EventRepository {
  /** Every event, soonest first. */
  list(): Promise<EventRecord[]>;
  /** Text filters match anywhere in the field, ignoring case. Soonest first. */
  search(filters: EventFilters): Promise<EventRecord[]>;
  findById(id: number): Promise<EventRecord | null>;
  /** Throws ConflictError when the code is already used. */
  create(data: EventData): Promise<EventRecord>;
  /** Throws ConflictError when the code is already used. Null when the event is gone. */
  update(id: number, data: EventUpdate): Promise<EventRecord | null>;
  /** Null when the event is gone. */
  addSeats(id: number, seats: number): Promise<EventRecord | null>;
  hasBookings(id: number): Promise<boolean>;
  /** False when the event is gone. */
  delete(id: number): Promise<boolean>;
}

export type Clock = () => Date;
