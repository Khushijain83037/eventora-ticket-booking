import type { ApiErrorBody, AuthResponse, Booking, EventInput, EventItem, EventSearch, User } from './types';

/** Same-origin by default: Vite proxies /api in development and nginx does in production. */
const BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details: { field: string; message: string }[] = [],
  ) {
    super(message);
    this.name = 'ApiError';
  }

  /** The first server message for a form field, if there is one. */
  fieldError(field: string): string | undefined {
    return this.details.find((d) => d.field === field)?.message;
  }
}

type Session = { token: string | null; onUnauthorized: () => void };
const session: Session = { token: null, onUnauthorized: () => {} };

/** Called by the auth provider so every request carries the current token. */
export function configureSession(token: string | null, onUnauthorized: () => void) {
  session.token = token;
  session.onUnauthorized = onUnauthorized;
}

async function request<T>(path: string, init: { method?: string; body?: unknown; signal?: AbortSignal } = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (init.body !== undefined) headers['Content-Type'] = 'application/json';
  if (session.token) headers.Authorization = `Bearer ${session.token}`;

  let res: Response;
  try {
    res = await fetch(`${BASE}/api${path}`, {
      method: init.method ?? 'GET',
      headers,
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      signal: init.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
    throw new ApiError(0, 'NETWORK', "Can't reach the server. Check your connection and try again.");
  }

  if (res.status === 204) return undefined as T;

  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const body = (data as ApiErrorBody | null)?.error;
    // A rejected token on a protected route means the session is over; login failures are not that.
    if (res.status === 401 && session.token) session.onUnauthorized();
    throw new ApiError(res.status, body?.code ?? 'HTTP_ERROR', body?.message ?? fallbackMessage(res.status), body?.details);
  }
  return data as T;
}

function fallbackMessage(status: number): string {
  if (status === 401) return 'Your session has ended. Log in again.';
  if (status === 403) return "You don't have permission to do that.";
  if (status === 404) return 'That item no longer exists.';
  if (status === 429) return 'Too many attempts. Wait a minute and try again.';
  if (status >= 500) return 'Something went wrong on our side. Try again in a moment.';
  return 'The request could not be completed.';
}

function toQuery(search: EventSearch): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(search)) {
    if (value !== undefined && value !== '') params.set(key, String(value));
  }
  return params.toString();
}

export const api = {
  register: (body: { name: string; email: string; password: string }) =>
    request<AuthResponse>('/auth/register', { method: 'POST', body }),
  login: (body: { email: string; password: string }) => request<AuthResponse>('/auth/login', { method: 'POST', body }),

  listEvents: (signal?: AbortSignal) => request<{ events: EventItem[] }>('/events', { signal }),
  searchEvents: (search: EventSearch, signal?: AbortSignal) =>
    request<{ events: EventItem[] }>(`/events/search?${toQuery(search)}`, { signal }),
  createEvent: (body: EventInput) => request<{ event: EventItem }>('/events', { method: 'POST', body }),
  updateEvent: (id: number, body: EventInput) => request<{ event: EventItem }>(`/events/${id}`, { method: 'PUT', body }),
  deleteEvent: (id: number) => request<void>(`/events/${id}`, { method: 'DELETE' }),
  addSeats: (id: number, seats: number) =>
    request<{ event: EventItem }>(`/events/${id}/add-seats`, { method: 'POST', body: { seats } }),

  bookTickets: (eventId: number, tickets: number) =>
    request<{ booking: Booking }>(`/events/${eventId}/book`, { method: 'POST', body: { tickets } }),
  myBookings: (signal?: AbortSignal) => request<{ bookings: Booking[] }>('/bookings/me', { signal }),
  cancelBooking: (id: number) => request<{ booking: Booking }>(`/bookings/${id}/cancel`, { method: 'POST' }),
};

export type { User };
