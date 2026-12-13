# Eventora: event ticket booking

Eventora is a full-stack ticket booking app built for the Incubyte TDD kata "Event Ticket Booking System". People sign up, browse and search upcoming events, book tickets and cancel bookings. Admins create, edit and delete events and release more seats.

**Live demo:** https://eventora-ticket-booking.vercel.app (API: https://eventora-api-nx69.onrender.com/api/health) (the free API sleeps when idle, so the first request can take up to a minute).

![Home page](docs/screenshots/home.jpg)

## Features

**Everyone**
- A home page with featured events, categories and a city picker. Browsing the actual event listings needs a login, as the brief requires; after logging in you return to the page you asked for.
- Sign-up (with confirm password) and login.

**Logged-in users**
- An events page with search by name, venue or city, category, date range and price range.
- An event details page with the full price, seats left, directions and similar events.
- Booking: choose how many tickets and see the total before confirming. The Book button is disabled when an event is sold out or has started.
- My bookings: a digital ticket with a copyable reference for every booking, split into Upcoming, Completed and Cancelled. Bookings can be cancelled until the event starts.
- Saved events, and recommendations once two or more are saved.

**Admins**
- Stats, search, category filter and paging over every event.
- Create, edit and delete events, and add seats. An event with bookings can't be deleted, so booking history is kept.

## Business rules

All of these are enforced by the API, not just the UI:

- Event codes are unique (case-insensitive).
- Tickets must be a whole number from 1 up to the seats left.
- Events that have started can't be booked.
- Each booking stores the user, event, tickets, the price at booking, total = price × tickets, the booking time and a status.
- Only the owner can cancel a booking, only before the event starts, and only once. Cancelled tickets go back on sale.
- Two people can't buy the same last seats: seats are taken in a single conditional database update inside a transaction. Integration tests race 8 buyers for 5 seats to prove it.

## Tech stack

| | |
|---|---|
| Backend | Node 22, TypeScript, Express 5, Prisma 6, PostgreSQL, Zod, bcrypt, JSON Web Tokens |
| Frontend | React 19, React Router 7, Tailwind CSS 4, Vite 6 |
| Tests | Vitest 4, Supertest, Testing Library, a real Postgres test database |

```
backend/   REST API: src/auth, src/events, src/bookings (business rules), src/http (Express), src/infra (Prisma, bcrypt, JWT)
frontend/  React app: src/features (pages), src/lib (rules and formatting), src/components (shared UI)
docs/      screenshots and raw test output
prompts/   the full AI chat history for this assessment
```

The services in `backend/src/events` and `backend/src/bookings` hold every rule and know nothing about HTTP or the database. That's what lets the unit tests run in milliseconds with in-memory repositories, while the integration tests check the Prisma side against real Postgres.

## Running it locally

You need **Node 22.11 or newer** and **PostgreSQL** (tested with 18) running on `localhost:5432`.

### 1. Backend

```powershell
cd backend
npm install
npm run db:setup
npm run dev
```

`npm run db:setup` (Windows PowerShell) does the whole database setup in one step:
1. Writes `backend/.env` and `backend/.env.test` with random secrets, including a password for a seeded admin account. Both files are git-ignored.
2. Creates a least-privilege `ticketing_app` role and the `ticketing` and `ticketing_test` databases. psql asks for your `postgres` password here.
3. Applies the migrations to both databases and loads an admin account and 12 sample events.

The API then runs on http://localhost:3000.

<details>
<summary>On macOS or Linux, or setting up by hand</summary>

```bash
cd backend
npm install
psql -U postgres -f scripts/setup-db.sql      # asks for a password for the ticketing_app role
cp .env.example .env                          # then fill in DATABASE_URL, JWT_SECRET and the ADMIN_ values
cp .env.example .env.test                     # point DATABASE_URL at ticketing_test, set NODE_ENV=test and BCRYPT_COST=4
npx prisma migrate deploy
DATABASE_URL="<the ticketing_test URL>" npx prisma migrate deploy
npm run db:seed
npm run dev
```
</details>

### 2. Frontend

In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. Vite forwards `/api` to the backend on port 3000.

### 3. Logging in

- **User:** create an account on the sign-up page.
- **Admin:** use `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `backend/.env`. There is deliberately no way to sign up as an admin.

### Tests

```powershell
cd backend; npm test       # 143 tests, including 6 against the test database
cd frontend; npm test      # 109 tests
```

See [TEST_REPORT.md](TEST_REPORT.md) for the results and coverage.

## API

Every route except register, login and health needs `Authorization: Bearer <token>`. Errors look like `{ "error": { "code", "message", "details"? } }`. Money is in paise (`priceCents`) and dates are ISO 8601 in UTC.

| Method | Path | Who | Response |
|---|---|---|---|
| POST | `/api/auth/register` | anyone | 201 `{ user, token }` |
| POST | `/api/auth/login` | anyone | 200 `{ user, token }` |
| GET | `/api/events` | logged in | `{ events }`, soonest first |
| GET | `/api/events/search?name=&venue=&category=&from=&to=&minPriceCents=&maxPriceCents=` | logged in | `{ events }` |
| POST | `/api/events` | admin | 201 `{ event }` |
| PUT | `/api/events/:id` | admin | `{ event }`. Seats are not changed by an edit; use add-seats. |
| DELETE | `/api/events/:id` | admin | 204, or 409 if the event has bookings |
| POST | `/api/events/:id/add-seats` | admin | `{ event }`, body `{ seats }` |
| POST | `/api/events/:id/book` | logged in | 201 `{ booking }`, body `{ tickets }` |
| GET | `/api/bookings/me` | logged in | `{ bookings }`, newest first |
| POST | `/api/bookings/:id/cancel` | owner | `{ booking }` |

## Security

- Passwords are hashed with bcrypt (cost 12). They must be at least 8 characters and at most 72 bytes, because bcrypt ignores anything longer.
- JWTs are signed with HS256 only (`alg: none` and algorithm swaps are refused) and expire after an hour.
- The admin role is read from the database on every request, so a token can't grant more than the account has.
- Login and sign-up allow 20 attempts per IP every 15 minutes. A wrong password and an unknown email get the same answer.
- Every input is checked with Zod and unknown fields are dropped, so a request can't set its own `role` or `id`.
- Helmet security headers, CORS for the configured frontend origin only, a 10 kB body limit, `Cache-Control: no-store`, and no stack traces or database errors in responses.
- The database enforces non-negative seats and prices, at least one ticket, and total = price × tickets.
- The server refuses to start with a short or placeholder JWT secret. Secrets live only in the git-ignored `.env` files, and no source maps are shipped.

## Deploying

The live demo runs on free tiers: PostgreSQL on [Neon](https://neon.tech), the API on [Render](https://render.com) and the frontend on [Vercel](https://vercel.com). No secret is stored in the repository.

1. **Database (Neon):** create a project and copy the **direct** connection string (connection pooling off), since Prisma migrations need a direct connection.
2. **API (Render):** New → Blueprint → pick this repo. [`render.yaml`](render.yaml) builds the API, runs `prisma migrate deploy`, seeds the admin and sample events, and generates `JWT_SECRET`. When asked, fill in `DATABASE_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` and `FRONTEND_ORIGIN` (the Vercel address from step 3, which can be added after the first deploy).
3. **Frontend (Vercel):** import the repo with root directory `frontend` and set `VITE_API_URL` to the Render address (for example `https://eventora-api.onrender.com`). [`frontend/vercel.json`](frontend/vercel.json) sends every route to the single-page app.
4. Put the Vercel address in Render's `FRONTEND_ORIGIN` so CORS lets it through, and redeploy the API.

## Screenshots

| | |
|---|---|
| ![Events page with search filters](docs/screenshots/events.jpg) | ![Event details page](docs/screenshots/event-details.jpg) |
| Events with search and filters | Event details |
| ![Choosing tickets before booking](docs/screenshots/booking.jpg) | ![My bookings with a digital ticket](docs/screenshots/my-bookings.jpg) |
| Booking, with the total before confirming | My bookings |
| ![Admin event management](docs/screenshots/admin.jpg) | ![Login page](docs/screenshots/login.jpg) |
| Admin: manage events | Login |

## How it was built

Test-first throughout: each rule started as a failing test in a `test: … (red)` commit, followed by a `feat: … (green)` commit that made it pass. `git log` tells the story in order. One example: a test against the real database showed that saving an edited event put back the seat count from when the form was opened, which would re-sell seats booked in the meantime. Commits `c09197a` (red) and `4c38cb8` (green) fixed it.

## My AI Usage

### Tools

- **Claude Code** (Anthropic), in the Claude desktop app, with the Claude Opus 5.5 model. This was the only AI tool I used.

### How I used it

I worked with Claude Code as a pair programmer for the whole project, steering it with the assessment brief and my own design references. The complete, unedited conversation is in [prompts/](prompts/).

- **Planning:** I gave it the assessment PDF and asked it to propose the data model, API shape and project structure, then agreed the stack (Express, Prisma, Postgres, React).
- **Tests first:** for each feature it wrote the failing tests first and committed them as red, then wrote the code to pass them and committed that as green. This covered registration and login, events, bookings, cancellation, the HTTP layer and the frontend rules.
- **Backend:** it wrote the services, the Prisma repositories with transactional seat booking, the Express routes and middleware, the migration with database CHECK constraints, and the one-step database setup script.
- **Frontend and design:** I shared screenshots of designs I liked and kept pushing back ("it looks AI-generated", "make it feel like a real product") until the UI matched what I wanted. When a design suggestion clashed with the brief (for example letting guests browse events), I told it the PDF always wins and it kept the events behind login.
- **Review and debugging:** I asked it to act as a senior developer and review the whole app. That found real problems, for example passwords silently truncated at 72 bytes by bcrypt, logout not syncing across tabs, and editing an event resetting its live seat count. It also checked every page in a browser at five screen widths.
- **Documentation:** it drafted this README, the test report and the script that exports the chat history.

Every commit it helped with carries a `Co-Authored-By: Claude` trailer.

### Reflection

AI made me much faster, especially on the parts that are slow to type but easy to check: test cases, validation schemas, repetitive UI and setup scripts. Working test-first kept that speed honest. Because every rule had a failing test before any code, I could see exactly what each piece of generated code was meant to do and check that it did it, rather than trusting it.

It wasn't hands-off. Its first designs looked generic until I gave it concrete references and direct feedback, and I had to hold it to the brief when a nice-to-have conflicted with a requirement. I also kept control of anything sensitive: it never saw my database password, and real secrets stay in git-ignored files. The biggest lesson was that AI is most useful when I'm clear about what I want and check what comes back, much like working with a fast but new teammate.
