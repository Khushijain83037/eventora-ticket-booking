# Test report

Run on 13 December 2026 on Windows 11 with Node 22.11 and PostgreSQL 18. The full, unedited output of each run, including every test name and coverage per file, is in [docs/test-report/backend.txt](docs/test-report/backend.txt) and [docs/test-report/frontend.txt](docs/test-report/frontend.txt).

| Suite | Test files | Tests | Result |
|---|---|---|---|
| Backend (Vitest + Supertest + real Postgres) | 7 | 143 | ✅ all passed |
| Frontend (Vitest + Testing Library) | 13 | 109 | ✅ all passed |
| **Total** | **20** | **252** | **✅ 252 passed, 0 failed, 0 skipped** |

Both builds succeed (`npm run build` in each folder) and `npm audit` reports 0 vulnerabilities in both.

## How to run

```powershell
cd backend
npm test                 # all backend tests (the database tests need npm run db:setup first)
npm run test:coverage    # the same with a coverage report

cd ../frontend
npm test
npx vitest run --coverage
```

Without a `backend/.env.test` file, the 6 database tests are skipped and the other 137 still run.

## Backend

| File | Tests | What it proves |
|---|---|---|
| `tests/unit/auth.service.test.ts` | 18 | Sign-up and login rules: hashed passwords, no hash in responses, nobody can sign up as admin, emails trimmed and lower-cased, duplicate emails refused, the same error for a wrong password and an unknown email, the 8-character minimum and the 72-byte bcrypt limit. |
| `tests/unit/event.service.test.ts` | 47 | Creating, listing, searching, editing, adding seats to and deleting events: unique case-insensitive codes, every field validated, start times must be in the future, safe image links only, combined search filters, editing never overwrites the live seat count, events with bookings can't be deleted. |
| `tests/unit/booking.service.test.ts` | 23 | Booking and cancelling: user, event, tickets, total = price at booking × tickets, booking time and status are stored; tickets must be a whole number from 1 to the seats left; no booking once an event has started; buyers racing for the last seats can't oversell; only the owner can cancel, only before the event starts, never twice, and the seats come back exactly once. |
| `tests/unit/config.test.ts` | 7 | The server refuses to start with a missing database URL, a short or placeholder JWT secret, a weak bcrypt cost in production or an unreadable token lifetime, and never prints a secret value in the error. |
| `tests/unit/jwt.test.ts` | 6 | Tokens it signed are accepted; tokens with another secret, expired tokens, unsigned `alg: none` tokens, unknown roles and garbage are refused. |
| `tests/http/api.test.ts` | 36 | Every route through Express: status codes and JSON shapes; every event and booking route needs a login; changes to events need an admin, and the role is read from the database, not trusted from the token; rate-limited login (429); malformed JSON (400), oversized bodies (413), unknown routes (404), and unexpected errors hidden behind a generic 500; security headers, `Cache-Control: no-store` and CORS for the configured origin only. |
| `tests/integration/api.db.test.ts` | 6 | Against a real Postgres test database: bcrypt hashes are stored, real JWTs work and tampered ones don't, the full create, search, book, edit, cancel and delete flow, 8 parallel buyers for 5 seats give exactly 2 bookings of 2 tickets, 3 parallel cancels return the seats once, and the database itself refuses negative seats. |

### Backend coverage

| | Statements | Branches | Functions | Lines |
|---|---|---|---|---|
| All backend code | 89.93% | 75.31% | 95.83% | 92.75% |
| Business rules (`src/events`, `src/bookings`) | 96–100% | 92–96% | 100% | 98–100% |
| HTTP layer (`src/http`) | 97.59% | 91.66% | 96% | 100% |

The lowest figure is `src/infra/prisma.repositories.ts` (67% of statements). The integration tests take its main paths, but not the rarer database error branches, such as a duplicate code arriving from two admins at the same moment.

## Frontend

| File | Tests | What it proves |
|---|---|---|
| `src/lib/booking.test.ts` | 26 | When the Book button is offered (sold out, started), ticket-count validation, when a booking can be cancelled, seat labels. |
| `src/lib/format.test.ts` | 20 | Rupee prices with Indian grouping, converting rupees to paise without rounding errors, dates in local time, and search date ranges that include the whole last day. |
| `src/lib/eventImages.test.ts` | 14 | Only https or bundled image links are shown; category photos as fallback. |
| `src/features/events/EventCard.test.tsx` | 8 | Event cards: details shown, Book disabled when sold out or started, no save button when signed out, save toggle, link to the details page. |
| `src/lib/eventDetails.test.ts` | 7 | Similar-event suggestions, directions links and booking states (upcoming, completed, cancelled). |
| `src/features/events/BookDialog.test.tsx` | 6 | Choosing a ticket quantity up to the seats left, the total shown before confirming, invalid counts blocked, a double click books only once, server errors shown. |
| `src/lib/adminTable.test.ts` | 6 | Admin stats, search, category filter and paging. |
| `src/lib/weekend.test.ts` | 6 | The "this weekend" date range. |
| `src/lib/registration.test.ts` | 4 | Sign-up form checks, including confirm password and the 72-byte limit. |
| `src/auth/returnPath.test.ts` | 3 | After login, users return to the page they asked for, and never to another site. |
| `src/lib/recommend.test.ts`, `saved.test.ts`, `cities.test.ts` | 9 | Recommendations from saved events, saved-event storage, nearest city. |

### Frontend coverage

| | Statements | Branches | Functions | Lines |
|---|---|---|---|---|
| Logic (`src/lib`) | 84.8% | 86.88% | 78.2% | 85.71% |
| All frontend code | 26.88% | 23.86% | 23.32% | 26.87% |

The frontend's rules and calculations live in `src/lib` and are tested there. Most page components have no tests of their own; I checked them by hand in the browser instead, at 375, 768, 1024, 1440 and 1920 px wide. Component tests for the pages would be the next thing to add.

## Checked by hand in the browser

With the real API and database running, I used the app at http://localhost:5173 to check sign-up with confirm password, the event list loading from the API, booking 2 tickets, the booking showing in My bookings, cancelling it (seats returned), a normal user being sent away from /admin, the API answering 403 to a normal user's token even with "ADMIN" faked in the browser, and 401 to a tampered token.
