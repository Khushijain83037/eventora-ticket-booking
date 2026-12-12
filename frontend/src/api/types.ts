/**
 * Shapes of the REST API's JSON. Dates are ISO 8601 strings in UTC and
 * money is integer cents (paise), matching the backend's data model.
 */

export type Role = 'USER' | 'ADMIN';
export type Category = 'CONCERT' | 'COMEDY' | 'FESTIVAL' | 'WORKSHOP' | 'THEATRE' | 'SPORTS' | 'ART' | 'CONFERENCE';
export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface EventItem {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: Category;
  startsAt: string;
  priceCents: number;
  seatsAvailable: number;
  /** Poster image: an https URL or a path under /images/. Null uses a category photo. */
  imageUrl: string | null;
}

export type EventInput = Omit<EventItem, 'id'>;

export interface Booking {
  id: number;
  tickets: number;
  unitPriceCents: number;
  totalPriceCents: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
  event: Pick<EventItem, 'id' | 'code' | 'name' | 'venue' | 'category' | 'startsAt'>;
}

export interface EventSearch {
  name?: string;
  venue?: string;
  category?: Category;
  from?: string;
  to?: string;
  minPriceCents?: number;
  maxPriceCents?: number;
}

export interface ApiErrorBody {
  error: { code: string; message: string; details?: { field: string; message: string }[] };
}
