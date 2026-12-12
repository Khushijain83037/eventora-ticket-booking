/**
 * Local sample data: one admin account and a spread of upcoming events.
 * The admin's details come from ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD in
 * .env, so no credential is ever written in the repository.
 * Safe to run twice: existing users and event codes are left alone.
 */
import { PrismaClient, type Category } from '@prisma/client';
import bcrypt from 'bcrypt';
import { config as loadEnv } from 'dotenv';
import { registerSchema } from '../src/auth/auth.schemas.js';
import { loadConfig } from '../src/config.js';

loadEnv({ quiet: true });
const config = loadConfig(process.env);
const db = new PrismaClient({ datasourceUrl: config.databaseUrl });

const day = 24 * 60 * 60 * 1000;
/** Days from now at a fixed local evening time, so the sample stays in the future. */
function inDays(days: number, hour = 19, minute = 0): Date {
  const d = new Date(Date.now() + days * day);
  d.setHours(hour, minute, 0, 0);
  return d;
}

const events: { code: string; name: string; venue: string; category: Category; days: number; hour?: number; price: number; seats: number }[] = [
  { code: 'MONSOON-HYD', name: 'Monsoon Indie Night', venue: 'Shilpakala Vedika, Hyderabad', category: 'CONCERT', days: 6, price: 1499, seats: 400 },
  { code: 'LAUGH-MUM', name: 'Late Laughs: Stand-up Showcase', venue: 'Canvas Laugh Club, Mumbai', category: 'COMEDY', days: 3, hour: 21, price: 799, seats: 120 },
  { code: 'SUNSET-GOA', name: 'Sunset Sound Festival', venue: 'Vagator Beach, Goa', category: 'FESTIVAL', days: 40, hour: 16, price: 3999, seats: 2500 },
  { code: 'POTTERY-BLR', name: 'Wheel-throwing Pottery Workshop', venue: 'Clay Studio, Indiranagar, Bengaluru', category: 'WORKSHOP', days: 9, hour: 11, price: 2200, seats: 16 },
  { code: 'TAGORE-KOL', name: 'Chitra: A Tagore Dance Drama', venue: 'Rabindra Sadan, Kolkata', category: 'THEATRE', days: 14, hour: 18, price: 600, seats: 300 },
  { code: 'DERBY-CHE', name: 'Chennai City Derby', venue: 'Jawaharlal Nehru Stadium, Chennai', category: 'SPORTS', days: 11, hour: 19, price: 450, seats: 8000 },
  { code: 'MODERN-DEL', name: 'New Voices in Modern Art', venue: 'Bikaner House, Delhi', category: 'ART', days: 5, hour: 11, price: 300, seats: 200 },
  { code: 'DEVSUMMIT-PUN', name: 'Pune Developer Summit', venue: 'JW Marriott, Pune', category: 'CONFERENCE', days: 21, hour: 9, price: 4999, seats: 600 },
  { code: 'GARBA-AHM', name: 'Navratri Garba Night', venue: 'GMDC Ground, Ahmedabad', category: 'FESTIVAL', days: 30, hour: 20, price: 999, seats: 5000 },
  { code: 'FOLK-JAI', name: 'Rajasthani Folk Evening', venue: 'Jawahar Kala Kendra, Jaipur', category: 'CONCERT', days: 8, hour: 18, price: 700, seats: 250 },
  { code: 'JAZZ-KOC', name: 'Backwater Jazz Sessions', venue: 'Bolgatty Palace, Kochi', category: 'CONCERT', days: 17, hour: 19, price: 1800, seats: 180 },
  { code: 'IMPROV-HYD', name: 'Improv Night Live', venue: 'Lamakaan, Hyderabad', category: 'COMEDY', days: 2, hour: 20, price: 499, seats: 3 },
];

async function seedAdmin() {
  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    console.log('ADMIN_EMAIL and ADMIN_PASSWORD are not set in .env: skipping the admin account.');
    return;
  }
  const admin = registerSchema.parse({ name: ADMIN_NAME || 'Admin', email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
  const existing = await db.user.findUnique({ where: { email: admin.email } });
  if (existing) {
    if (existing.role !== 'ADMIN') await db.user.update({ where: { id: existing.id }, data: { role: 'ADMIN' } });
    console.log(`Admin account ready: ${admin.email}`);
    return;
  }
  const passwordHash = await bcrypt.hash(admin.password, config.bcryptCost);
  await db.user.create({ data: { name: admin.name, email: admin.email, passwordHash, role: 'ADMIN' } });
  console.log(`Admin account created: ${admin.email}`);
}

async function seedEvents() {
  let added = 0;
  for (const e of events) {
    if (await db.event.findUnique({ where: { code: e.code } })) continue;
    await db.event.create({
      data: {
        code: e.code,
        name: e.name,
        venue: e.venue,
        category: e.category,
        startsAt: inDays(e.days, e.hour),
        priceCents: e.price * 100,
        seatsAvailable: e.seats,
      },
    });
    added++;
  }
  console.log(`Sample events: ${added} added, ${events.length - added} already there.`);
}

try {
  await seedAdmin();
  await seedEvents();
} finally {
  await db.$disconnect();
}
