import type { PrismaClient } from '@prisma/client';
import { AuthService } from './auth/auth.service.js';
import { BookingService } from './bookings/booking.service.js';
import type { Config } from './config.js';
import { EventService } from './events/event.service.js';
import type { AppDeps } from './http/app.js';
import { PrismaBookingRepository, PrismaEventRepository, PrismaUserRepository } from './infra/prisma.repositories.js';
import { BcryptHasher, JwtTokenService } from './infra/security.js';

/** Wires the real database and crypto into the services. */
export function buildDeps(db: PrismaClient, config: Config): AppDeps {
  const clock = () => new Date();
  const users = new PrismaUserRepository(db);
  const events = new PrismaEventRepository(db);
  const tokens = new JwtTokenService(config.jwtSecret, config.jwtExpiresIn);
  return {
    auth: new AuthService(users, new BcryptHasher(config.bcryptCost), tokens),
    events: new EventService(events, clock),
    bookings: new BookingService(events, new PrismaBookingRepository(db), clock),
    users,
    tokens,
    corsOrigins: config.corsOrigins,
    authRateLimit: { windowMs: 15 * 60_000, max: config.env === 'test' ? 10_000 : 20 },
    trustProxy: config.trustProxy,
  };
}
