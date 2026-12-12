/**
 * The HTTP layer, tested with supertest against in-memory repositories:
 * routes, status codes, response shapes, authentication, authorization and
 * the security middleware. No database is needed.
 */
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { AuthService } from '../../src/auth/auth.service.js';
import { BookingService } from '../../src/bookings/booking.service.js';
import { EventService } from '../../src/events/event.service.js';
import { createApp, type AppDeps } from '../../src/http/app.js';
import { FakePasswordHasher, FakeTokenService, InMemoryStore, InMemoryUserRepository } from '../support/fakes.js';

const NOW = new Date('2027-01-01T00:00:00Z');
const ORIGIN = 'http://localhost:5173';

const eventBody = {
  code: 'ARIJIT-MUM-27',
  name: 'Arijit Singh Live',
  venue: 'NSCI Dome, Mumbai',
  category: 'CONCERT',
  startsAt: '2027-03-01T14:30:00.000Z',
  priceCents: 150_000,
  seatsAvailable: 5,
  imageUrl: null,
};

function build(overrides: Partial<AppDeps> = {}) {
  const users = new InMemoryUserRepository();
  const tokens = new FakeTokenService();
  const store = new InMemoryStore();
  const clock = () => NOW;
  const deps: AppDeps = {
    auth: new AuthService(users, new FakePasswordHasher(), tokens),
    events: new EventService(store.eventRepo, clock),
    bookings: new BookingService(store.eventRepo, store.bookingRepo, clock),
    users,
    tokens,
    corsOrigins: [ORIGIN],
    authRateLimit: { windowMs: 60_000, max: 100 },
    logError: () => {},
    ...overrides,
  };
  return { app: createApp(deps), users, store };
}

describe('HTTP API', () => {
  let ctx: ReturnType<typeof build>;
  let userToken: string;
  let adminToken: string;
  let otherToken: string;

  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

  beforeEach(async () => {
    ctx = build();
    const register = (name: string, email: string) =>
      request(ctx.app).post('/api/auth/register').send({ name, email, password: 'correct-horse-9' });
    userToken = (await register('Asha Rao', 'asha@example.com')).body.token;
    otherToken = (await register('Ravi Kumar', 'ravi@example.com')).body.token;
    const admin = (await register('Admin', 'admin@example.com')).body;
    ctx.users.users.find((u) => u.id === admin.user.id)!.role = 'ADMIN';
    adminToken = `token-for-${admin.user.id}-ADMIN`;
  });

  describe('auth', () => {
    it('registers a user and returns 201 with the user and a token', async () => {
      const res = await request(ctx.app)
        .post('/api/auth/register')
        .send({ name: 'Meera', email: 'meera@example.com', password: 'correct-horse-9' });

      expect(res.status).toBe(201);
      expect(res.body.user).toEqual({ id: 4, name: 'Meera', email: 'meera@example.com', role: 'USER' });
      expect(res.body.token).toBeTypeOf('string');
    });

    it('logs in with 200', async () => {
      const res = await request(ctx.app).post('/api/auth/login').send({ email: 'asha@example.com', password: 'correct-horse-9' });

      expect(res.status).toBe(200);
      expect(res.body.user.email).toBe('asha@example.com');
    });

    it('answers a wrong password with 401 and a JSON error', async () => {
      const res = await request(ctx.app).post('/api/auth/login').send({ email: 'asha@example.com', password: 'nope-nope-1' });

      expect(res.status).toBe(401);
      expect(res.body).toEqual({ error: { code: 'UNAUTHORIZED', message: 'Invalid email or password' } });
    });

    it('answers invalid input with 400 and the field that is wrong', async () => {
      const res = await request(ctx.app).post('/api/auth/register').send({ name: 'X', email: 'bad', password: 'correct-horse-9' });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(res.body.error.details).toContainEqual({ field: 'email', message: 'Enter a valid email address' });
    });

    it('answers a duplicate email with 409', async () => {
      const res = await request(ctx.app)
        .post('/api/auth/register')
        .send({ name: 'Asha', email: 'asha@example.com', password: 'correct-horse-9' });

      expect(res.status).toBe(409);
    });

    it('limits repeated login attempts with 429', async () => {
      const limited = build({ authRateLimit: { windowMs: 60_000, max: 3 } });
      const attempt = () => request(limited.app).post('/api/auth/login').send({ email: 'a@example.com', password: 'x' });

      for (let i = 0; i < 3; i++) await attempt();
      const res = await attempt();

      expect(res.status).toBe(429);
      expect(res.body.error.code).toBe('TOO_MANY_REQUESTS');
    });
  });

  describe('authentication on protected routes', () => {
    it.each([
      ['GET', '/api/events'],
      ['GET', '/api/events/search?name=a'],
      ['POST', '/api/events'],
      ['PUT', '/api/events/1'],
      ['DELETE', '/api/events/1'],
      ['POST', '/api/events/1/add-seats'],
      ['POST', '/api/events/1/book'],
      ['GET', '/api/bookings/me'],
      ['POST', '/api/bookings/1/cancel'],
    ])('%s %s needs a login', async (method, path) => {
      const res = await request(ctx.app)[method.toLowerCase() as 'get'](path);

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('rejects a token that does not verify', async () => {
      const res = await request(ctx.app).get('/api/events').set(auth('forged'));

      expect(res.status).toBe(401);
    });

    it('rejects a valid token for a user who no longer exists', async () => {
      const res = await request(ctx.app).get('/api/events').set(auth('token-for-99-USER'));

      expect(res.status).toBe(401);
    });

    it('rejects a token sent without the Bearer scheme', async () => {
      const res = await request(ctx.app).get('/api/events').set('Authorization', userToken);

      expect(res.status).toBe(401);
    });
  });

  describe('admin-only routes', () => {
    it.each([
      ['POST', '/api/events'],
      ['PUT', '/api/events/1'],
      ['DELETE', '/api/events/1'],
      ['POST', '/api/events/1/add-seats'],
    ])('%s %s is refused to a normal user with 403', async (method, path) => {
      const res = await request(ctx.app)[method.toLowerCase() as 'post'](path).set(auth(userToken)).send(eventBody);

      expect(res.status).toBe(403);
    });

    it('trusts the role stored for the user, not the one written in the token', async () => {
      const res = await request(ctx.app).post('/api/events').set(auth('token-for-1-ADMIN')).send(eventBody);

      expect(res.status).toBe(403);
    });
  });

  describe('events', () => {
    it('lets an admin create, update, add seats to and delete an event', async () => {
      const created = await request(ctx.app).post('/api/events').set(auth(adminToken)).send(eventBody);
      expect(created.status).toBe(201);
      expect(created.body.event).toEqual({ id: 1, ...eventBody });

      const updated = await request(ctx.app).put('/api/events/1').set(auth(adminToken)).send({ ...eventBody, name: 'Encore' });
      expect(updated.status).toBe(200);
      expect(updated.body.event.name).toBe('Encore');

      const seats = await request(ctx.app).post('/api/events/1/add-seats').set(auth(adminToken)).send({ seats: 10 });
      expect(seats.status).toBe(200);
      expect(seats.body.event.seatsAvailable).toBe(15);

      const deleted = await request(ctx.app).delete('/api/events/1').set(auth(adminToken));
      expect(deleted.status).toBe(204);
    });

    it('lists and searches events for any logged-in user', async () => {
      await request(ctx.app).post('/api/events').set(auth(adminToken)).send(eventBody);

      const list = await request(ctx.app).get('/api/events').set(auth(userToken));
      const search = await request(ctx.app).get('/api/events/search?name=arijit&category=CONCERT').set(auth(userToken));
      const none = await request(ctx.app).get('/api/events/search?name=zakir').set(auth(userToken));

      expect(list.body.events).toHaveLength(1);
      expect(search.body.events).toHaveLength(1);
      expect(none.body.events).toEqual([]);
    });

    it('answers a duplicate code with 409', async () => {
      await request(ctx.app).post('/api/events').set(auth(adminToken)).send(eventBody);

      const res = await request(ctx.app).post('/api/events').set(auth(adminToken)).send(eventBody);

      expect(res.status).toBe(409);
    });

    it('answers a missing event with 404', async () => {
      const res = await request(ctx.app).put('/api/events/42').set(auth(adminToken)).send(eventBody);

      expect(res.status).toBe(404);
    });
  });

  describe('bookings', () => {
    beforeEach(async () => {
      await request(ctx.app).post('/api/events').set(auth(adminToken)).send(eventBody);
    });

    it('books tickets with 201 and shows them in My bookings', async () => {
      const booked = await request(ctx.app).post('/api/events/1/book').set(auth(userToken)).send({ tickets: 2 });

      expect(booked.status).toBe(201);
      expect(booked.body.booking).toEqual({
        id: 1,
        tickets: 2,
        unitPriceCents: 150_000,
        totalPriceCents: 300_000,
        status: 'CONFIRMED',
        bookedAt: NOW.toISOString(),
        cancelledAt: null,
        event: {
          id: 1,
          code: 'ARIJIT-MUM-27',
          name: 'Arijit Singh Live',
          venue: 'NSCI Dome, Mumbai',
          category: 'CONCERT',
          startsAt: '2027-03-01T14:30:00.000Z',
        },
      });

      const mine = await request(ctx.app).get('/api/bookings/me').set(auth(userToken));
      const theirs = await request(ctx.app).get('/api/bookings/me').set(auth(otherToken));
      expect(mine.body.bookings).toHaveLength(1);
      expect(theirs.body.bookings).toEqual([]);
    });

    it('answers too many tickets with 409 and keeps the seats', async () => {
      const res = await request(ctx.app).post('/api/events/1/book').set(auth(userToken)).send({ tickets: 6 });

      expect(res.status).toBe(409);
      expect(res.body.error.message).toBe('Only 5 seats are left');
    });

    it('lets the owner cancel, and nobody else', async () => {
      await request(ctx.app).post('/api/events/1/book').set(auth(userToken)).send({ tickets: 2 });

      const other = await request(ctx.app).post('/api/bookings/1/cancel').set(auth(otherToken));
      const owner = await request(ctx.app).post('/api/bookings/1/cancel').set(auth(userToken));
      const again = await request(ctx.app).post('/api/bookings/1/cancel').set(auth(userToken));

      expect(other.status).toBe(403);
      expect(owner.status).toBe(200);
      expect(owner.body.booking.status).toBe('CANCELLED');
      expect(again.status).toBe(409);
    });
  });

  describe('protection', () => {
    it('answers malformed JSON with 400, not a stack trace', async () => {
      const res = await request(ctx.app).post('/api/auth/login').set('Content-Type', 'application/json').send('{"email":');

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('BAD_REQUEST');
      expect(JSON.stringify(res.body)).not.toMatch(/at .*\.js/);
    });

    it('refuses a body larger than 10 kB with 413', async () => {
      const res = await request(ctx.app).post('/api/auth/login').send({ email: 'a@example.com', password: 'x'.repeat(20_000) });

      expect(res.status).toBe(413);
    });

    it('answers an unknown API route with a JSON 404', async () => {
      const res = await request(ctx.app).get('/api/nothing-here');

      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('NOT_FOUND');
    });

    it('hides unexpected errors behind a generic 500', async () => {
      const broken = build({
        events: { list: async () => { throw new Error('connection refused at db:5432'); } } as unknown as EventService,
      });
      const admin = await request(broken.app).post('/api/auth/register').send({ name: 'A', email: 'a@example.com', password: 'correct-horse-9' });

      const res = await request(broken.app).get('/api/events').set(auth(admin.body.token));

      expect(res.status).toBe(500);
      expect(res.body).toEqual({ error: { code: 'INTERNAL', message: 'Something went wrong. Try again later.' } });
    });

    it('sends security headers and no X-Powered-By', async () => {
      const res = await request(ctx.app).get('/api/health');

      expect(res.status).toBe(200);
      expect(res.headers['x-content-type-options']).toBe('nosniff');
      expect(res.headers['x-powered-by']).toBeUndefined();
      expect(res.headers['cache-control']).toBe('no-store');
    });

    it('allows the configured frontend origin and no other', async () => {
      const allowed = await request(ctx.app).get('/api/health').set('Origin', ORIGIN);
      const other = await request(ctx.app).get('/api/health').set('Origin', 'https://evil.example');

      expect(allowed.headers['access-control-allow-origin']).toBe(ORIGIN);
      expect(other.headers['access-control-allow-origin']).toBeUndefined();
    });
  });
});
