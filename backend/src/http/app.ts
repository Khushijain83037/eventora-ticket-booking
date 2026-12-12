import cors from 'cors';
import express, { type ErrorRequestHandler, type NextFunction, type Request, type RequestHandler, type Response } from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import { toPublicUser } from '../auth/auth.service.js';
import type { AuthService } from '../auth/auth.service.js';
import type { PublicUser, TokenService, UserRepository } from '../auth/auth.types.js';
import type { BookingService } from '../bookings/booking.service.js';
import type { BookingView } from '../bookings/booking.types.js';
import type { EventService } from '../events/event.service.js';
import type { EventRecord } from '../events/event.types.js';
import { DomainError, ForbiddenError, UnauthorizedError, ValidationError } from '../shared/errors.js';

export interface AppDeps {
  auth: AuthService;
  events: EventService;
  bookings: BookingService;
  users: UserRepository;
  tokens: TokenService;
  /** Exact frontend origins allowed by CORS. No wildcard. */
  corsOrigins: string[];
  /** Login and sign-up attempts allowed per IP in each window. */
  authRateLimit: { windowMs: number; max: number };
  /** Express "trust proxy" setting, so rate limits see the real client IP behind a proxy. */
  trustProxy?: boolean | number | string;
  logError?: (err: unknown) => void;
}

/** Builds the Express app from its services, so tests can pass in-memory ones. */
export function createApp(deps: AppDeps) {
  const app = express();
  if (deps.trustProxy !== undefined) app.set('trust proxy', deps.trustProxy);

  app.use(helmet());
  app.use(cors({ origin: deps.corsOrigins, methods: ['GET', 'POST', 'PUT', 'DELETE'], maxAge: 600 }));
  app.use(express.json({ limit: '10kb' }));
  // Responses carry tokens and personal data: never store them in shared caches.
  app.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  const authLimiter = rateLimit({
    windowMs: deps.authRateLimit.windowMs,
    limit: deps.authRateLimit.max,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(429).json({ error: { code: 'TOO_MANY_REQUESTS', message: 'Too many attempts. Wait a minute and try again.' } });
    },
  });

  const auth = express.Router();
  auth.use(authLimiter);
  auth.post('/register', async (req, res) => {
    res.status(201).json(await deps.auth.register(req.body));
  });
  auth.post('/login', async (req, res) => {
    res.json(await deps.auth.login(req.body));
  });
  app.use('/api/auth', auth);

  const authenticate = authenticator(deps);

  // Events are protected, as the brief requires: every route needs a login, and changes need an admin.
  const events = express.Router();
  events.use(authenticate);
  events.get('/', async (_req, res) => {
    res.json({ events: (await deps.events.list()).map(eventJson) });
  });
  events.get('/search', async (req, res) => {
    res.json({ events: (await deps.events.search(req.query)).map(eventJson) });
  });
  events.post('/', requireAdmin, async (req, res) => {
    res.status(201).json({ event: eventJson(await deps.events.create(req.body)) });
  });
  events.put('/:id', requireAdmin, async (req, res) => {
    res.json({ event: eventJson(await deps.events.update(req.params.id, req.body)) });
  });
  events.delete('/:id', requireAdmin, async (req, res) => {
    await deps.events.delete(req.params.id);
    res.status(204).end();
  });
  events.post('/:id/add-seats', requireAdmin, async (req, res) => {
    res.json({ event: eventJson(await deps.events.addSeats(req.params.id, req.body)) });
  });
  events.post('/:id/book', async (req, res) => {
    const booking = await deps.bookings.book(currentUser(res).id, req.params.id, req.body);
    res.status(201).json({ booking: bookingJson(booking) });
  });
  app.use('/api/events', events);

  const bookings = express.Router();
  bookings.use(authenticate);
  bookings.get('/me', async (_req, res) => {
    res.json({ bookings: (await deps.bookings.listMine(currentUser(res).id)).map(bookingJson) });
  });
  bookings.post('/:id/cancel', async (req, res) => {
    res.json({ booking: bookingJson(await deps.bookings.cancel(currentUser(res).id, req.params.id)) });
  });
  app.use('/api/bookings', bookings);

  app.use((_req, res) => {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Not found' } });
  });
  app.use(errorHandler(deps.logError ?? ((err) => console.error(err))));

  return app;
}

/** Accepts only "Bearer <token>", and loads the user so a deleted or demoted account loses access at once. */
function authenticator(deps: AppDeps): RequestHandler {
  return async (req, res, next) => {
    const match = /^Bearer ([A-Za-z0-9._~+/=-]+)$/.exec(req.get('authorization') ?? '');
    const payload = match?.[1] ? deps.tokens.verify(match[1]) : null;
    const user = payload ? await deps.users.findById(payload.sub) : null;
    if (!user) throw new UnauthorizedError('Log in to continue');
    res.locals.user = toPublicUser(user);
    next();
  };
}

function requireAdmin(_req: Request, res: Response, next: NextFunction) {
  if (currentUser(res).role !== 'ADMIN') throw new ForbiddenError('Only admins can do that');
  next();
}

function currentUser(res: Response): PublicUser {
  return res.locals.user as PublicUser;
}

function eventJson(e: EventRecord) {
  const { id, code, name, venue, category, startsAt, priceCents, seatsAvailable, imageUrl } = e;
  return { id, code, name, venue, category, startsAt, priceCents, seatsAvailable, imageUrl };
}

function bookingJson(b: BookingView) {
  const { id, tickets, unitPriceCents, totalPriceCents, status, bookedAt, cancelledAt, event } = b;
  const { id: eventId, code, name, venue, category, startsAt } = event;
  return {
    id,
    tickets,
    unitPriceCents,
    totalPriceCents,
    status,
    bookedAt,
    cancelledAt,
    event: { id: eventId, code, name, venue, category, startsAt },
  };
}

/** Domain errors become clean JSON; anything else is logged and hidden behind a generic 500. */
function errorHandler(logError: (err: unknown) => void): ErrorRequestHandler {
  return (err, _req, res, _next) => {
    if (err instanceof DomainError) {
      const details = err instanceof ValidationError && err.details.length ? { details: err.details } : {};
      res.status(err.status).json({ error: { code: err.code, message: err.message, ...details } });
      return;
    }
    const type = (err as { type?: string }).type;
    if (type === 'entity.parse.failed') {
      res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'The request body is not valid JSON' } });
      return;
    }
    if (type === 'entity.too.large') {
      res.status(413).json({ error: { code: 'PAYLOAD_TOO_LARGE', message: 'The request body is too large' } });
      return;
    }
    logError(err);
    res.status(500).json({ error: { code: 'INTERNAL', message: 'Something went wrong. Try again later.' } });
  };
}
