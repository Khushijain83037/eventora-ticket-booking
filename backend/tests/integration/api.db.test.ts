/**
 * End-to-end through Express, the Prisma repositories and a real Postgres
 * test database. Skipped until .env.test exists (npm run db:setup makes it).
 */
import { existsSync } from 'node:fs';
import { PrismaClient } from '@prisma/client';
import { config as loadEnv } from 'dotenv';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { buildDeps } from '../../src/composition.js';
import { loadConfig, type Config } from '../../src/config.js';
import { createApp } from '../../src/http/app.js';

const hasTestDb = existsSync('.env.test');

describe.skipIf(!hasTestDb)('API against the test database', () => {
  let db: PrismaClient;
  let app: ReturnType<typeof createApp>;
  let config: Config;

  const event = {
    code: 'DB-TEST-1',
    name: 'Integration Night',
    venue: 'Test Hall, Pune',
    category: 'CONCERT',
    startsAt: new Date(Date.now() + 7 * 24 * 3600_000).toISOString(),
    priceCents: 50_000,
    seatsAvailable: 5,
    imageUrl: null,
  };

  beforeAll(() => {
    const env: NodeJS.ProcessEnv = {};
    loadEnv({ path: '.env.test', processEnv: env, quiet: true });
    config = loadConfig(env);
    // Every test wipes the tables, so refuse anything but a *_test database.
    if (!/\/\w+_test(\?|$)/.test(config.databaseUrl)) throw new Error('.env.test must point at a database whose name ends in _test');
    db = new PrismaClient({ datasourceUrl: config.databaseUrl });
    app = createApp({ ...buildDeps(db, config), logError: () => {} });
  });

  afterAll(async () => {
    await db?.$disconnect();
  });

  beforeEach(async () => {
    await db.$executeRawUnsafe('TRUNCATE "Booking", "Event", "User" RESTART IDENTITY CASCADE');
  });

  async function signUp(email: string, admin = false) {
    const res = await request(app).post('/api/auth/register').send({ name: 'Test User', email, password: 'correct-horse-9' });
    if (admin) {
      await db.user.update({ where: { id: res.body.user.id }, data: { role: 'ADMIN' } });
    }
    return { Authorization: `Bearer ${res.body.token}` };
  }

  it('stores a bcrypt hash, never the password', async () => {
    await signUp('asha@example.com');

    const user = await db.user.findUniqueOrThrow({ where: { email: 'asha@example.com' } });
    expect(user.passwordHash).toMatch(/^\$2[aby]\$04\$/);
    expect(user.passwordHash).not.toContain('correct-horse-9');
  });

  it('issues a real JWT that the API accepts, and refuses a tampered one', async () => {
    const auth = await signUp('asha@example.com');
    const tampered = { Authorization: `${auth.Authorization.slice(0, -2)}xx` };

    expect((await request(app).get('/api/events').set(auth)).status).toBe(200);
    expect((await request(app).get('/api/events').set(tampered)).status).toBe(401);
  });

  it('runs the whole flow: create, search, book, cancel, delete rules', async () => {
    const admin = await signUp('admin@example.com', true);
    const user = await signUp('asha@example.com');

    const created = await request(app).post('/api/events').set(admin).send(event);
    expect(created.status).toBe(201);
    const id = created.body.event.id;

    const duplicate = await request(app).post('/api/events').set(admin).send({ ...event, code: 'db-test-1' });
    expect(duplicate.status).toBe(409);

    const search = await request(app).get('/api/events/search?name=INTEGRATION&venue=pune').set(user);
    expect(search.body.events).toHaveLength(1);

    const booked = await request(app).post(`/api/events/${id}/book`).set(user).send({ tickets: 2 });
    expect(booked.status).toBe(201);
    expect(booked.body.booking.totalPriceCents).toBe(100_000);

    // The price changes after booking; the booking keeps what was paid.
    await request(app).put(`/api/events/${id}`).set(admin).send({ ...event, priceCents: 90_000 });
    const mine = await request(app).get('/api/bookings/me').set(user);
    expect(mine.body.bookings[0].totalPriceCents).toBe(100_000);

    const blocked = await request(app).delete(`/api/events/${id}`).set(admin);
    expect(blocked.status).toBe(409);

    const cancelled = await request(app).post(`/api/bookings/${booked.body.booking.id}/cancel`).set(user);
    expect(cancelled.status).toBe(200);
    const after = await db.event.findUniqueOrThrow({ where: { id } });
    expect(after.seatsAvailable).toBe(5);
    expect(after.priceCents).toBe(90_000);

    const twice = await request(app).post(`/api/bookings/${booked.body.booking.id}/cancel`).set(user);
    expect(twice.status).toBe(409);
  });

  it('never oversells when many buyers race for the same seats', async () => {
    const admin = await signUp('admin@example.com', true);
    const buyers = await Promise.all(Array.from({ length: 8 }, (_, i) => signUp(`buyer${i}@example.com`)));
    const { body } = await request(app).post('/api/events').set(admin).send(event);

    const results = await Promise.all(
      buyers.map((auth) => request(app).post(`/api/events/${body.event.id}/book`).set(auth).send({ tickets: 2 })),
    );

    expect(results.filter((r) => r.status === 201)).toHaveLength(2);
    expect(results.filter((r) => r.status === 409)).toHaveLength(6);
    const after = await db.event.findUniqueOrThrow({ where: { id: body.event.id } });
    expect(after.seatsAvailable).toBe(1);
  });

  it('returns seats only once when the same booking is cancelled twice at once', async () => {
    const admin = await signUp('admin@example.com', true);
    const user = await signUp('asha@example.com');
    const { body } = await request(app).post('/api/events').set(admin).send(event);
    const booked = await request(app).post(`/api/events/${body.event.id}/book`).set(user).send({ tickets: 3 });

    const results = await Promise.all(
      [1, 2, 3].map(() => request(app).post(`/api/bookings/${booked.body.booking.id}/cancel`).set(user)),
    );

    expect(results.filter((r) => r.status === 200)).toHaveLength(1);
    const after = await db.event.findUniqueOrThrow({ where: { id: body.event.id } });
    expect(after.seatsAvailable).toBe(5);
  });

  it('enforces non-negative seats in the database itself', async () => {
    const created = await db.event.create({ data: { ...event, startsAt: new Date(event.startsAt), category: 'CONCERT' } });

    await expect(db.event.update({ where: { id: created.id }, data: { seatsAvailable: -1 } })).rejects.toThrow();
  });
});
