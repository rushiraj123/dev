# EventPass: Event Ticket Booking System

A full-stack ticket booking app, built test-first for the Incubyte **Event Ticket Booking System** TDD kata.

Users register, browse and search upcoming events, book tickets and manage or cancel their bookings. Admins create, update and delete events and release more seats. All business rules are enforced by a REST API backed by SQLite, and both API and UI are covered by automated tests (**214 tests**, ~99% line coverage on the backend).

![Events dashboard](docs/screenshots/02-events.png)

---

## Contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Running the tests](#running-the-tests)
- [Screenshots](#screenshots)
- [API reference](#api-reference)
- [Business rules and where they live](#business-rules-and-where-they-live)
- [Architecture](#architecture)
- [Design decisions and trade-offs](#design-decisions-and-trade-offs)
- [How the project was built (TDD and commit history)](#how-the-project-was-built-tdd-and-commit-history)
- [My AI Usage](#my-ai-usage)

---

## Features

**Everyone (signed in)**
- Register and log in (JWT; the session survives a page refresh and is cleared automatically when the token expires).
- Dashboard of upcoming events, shown as tickets with category, date, venue, price and live seat availability ("Only 4 seats left", "Sold out").
- Search by name, one-click category filter, and an expandable panel for venue, date range and price range.
- **Book** button on every event, opening a dialog with a ticket-quantity stepper and live total. It is **disabled** for sold-out events and for events that have already started.
- **My bookings** lists each booking with its tickets, total paid and status (Confirmed / Event started / Cancelled). A **Cancel** button appears only on bookings that can still be cancelled, and asks for confirmation first.

**Admins**
- Admin console with stats and a table of events (optionally including past events).
- Create, edit (only changed fields are sent) and delete events, and add seats, all through dialogs with client-side validation that mirrors the API.

**Quality-of-life**
- Responsive from 360px phones to wide desktops, with an accessible modal (focus management, Escape to close), toasts, skeleton loading, and empty and error states with retry.

## Tech stack

| Layer | Choice |
| --- | --- |
| Backend | Node.js + TypeScript, **Express 5**, zod (validation), jsonwebtoken (JWT), bcryptjs |
| Database | **SQLite** (file-based) through Node's built-in `node:sqlite` driver, so there is no native build step |
| Frontend | **React 19** + TypeScript, **Tailwind CSS v4**, React Router, Vite |
| Testing | **Vitest** everywhere. Supertest for the HTTP API, Testing Library + jsdom for the UI. v8 coverage |

## Getting started

### Prerequisites

- **Node.js 22.13 or newer** (the backend uses the built-in `node:sqlite` module; developed and tested on Node 26).
- npm.

### 1. Backend (API on http://localhost:4000)

```bash
cd backend
npm install
cp .env.example .env        # adjust JWT_SECRET / admin credentials if you like
npm run seed                # creates the SQLite DB, the admin, a demo user and demo events
npm run dev                 # starts the API with auto-reload
```

The database file is created at `backend/data/event-booking.db` (configurable with `DATABASE_PATH`). `npm run seed` is idempotent and can be re-run at any time.

### 2. Frontend (SPA on http://localhost:5173)

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. In development Vite proxies `/api` to the backend, so no CORS setup is needed. (For a separately hosted API, build with `VITE_API_URL=https://your-api.example.com`.)

### Demo accounts (created by `npm run seed`)

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@example.com` | `Admin@12345` (from `ADMIN_*` in `.env`) |
| User | `demo@example.com` | `Demo@12345` |

You can also register new users from the UI. Registration always creates a regular user; see [design decisions](#design-decisions-and-trade-offs) for how admins are created.

### Production build

```bash
cd backend && npm run build && npm start     # compiled JS in backend/dist
cd frontend && npm run build                 # static files in frontend/dist
```

## Running the tests

```bash
cd backend  && npm test                 # 133 tests
cd frontend && npm test                 # 81 tests
npm run test:coverage                   # in either folder, for a coverage table + HTML report
./scripts/test-report.sh                # from the repo root: regenerates docs/TEST_REPORT.md
```

**Test report:** [docs/TEST_REPORT.md](docs/TEST_REPORT.md) contains the full verbose output of both suites with coverage.

| Suite | Tests | Statements | Branches | Lines |
| --- | --- | --- | --- | --- |
| Backend | 133 passed | 98.9% | 95.0% | 99.1% |
| Frontend | 81 passed | 92.1% | 87.0% | 94.5% |

How the backend is tested:
- **API specs** (`backend/tests/*.test.ts`) send real HTTP requests with Supertest to an app wired exactly as in production, backed by a fresh SQLite database per test (`:memory:`; the running app uses a file). Time is controlled with an injected `FakeClock`, so rules like "an event that has started can't be booked" are deterministic.
- **Unit specs** (`backend/tests/unit`) cover config, persistence, JWT edge cases, the error handler and race conditions. These tests make a service read stale data while another writer gets in first, which proves the database-level guards still prevent overselling and double cancellation.

## Screenshots

| | |
| --- | --- |
| **Login**<br>![Login](docs/screenshots/01-login.png) | **Events dashboard**<br>![Events](docs/screenshots/02-events.png) |
| **Search and filters**<br>![Filters](docs/screenshots/03-search-filters.png) | **Booking dialog**<br>![Booking](docs/screenshots/04-booking-dialog.png) |
| **Booking confirmed**<br>![Booked](docs/screenshots/05-booked-toast.png) | **Cancel confirmation**<br>![Cancel](docs/screenshots/06-cancel-confirm.png) |
| **My bookings**<br>![My bookings](docs/screenshots/07-my-bookings.png) | **Admin console**<br>![Admin](docs/screenshots/08-admin.png) |
| **Admin: new event**<br>![New event](docs/screenshots/09-admin-new-event.png) | **Admin: add seats**<br>![Add seats](docs/screenshots/10-admin-add-seats.png) |

<p align="center"><b>Mobile</b><br><img src="docs/screenshots/11-mobile-events.png" alt="Mobile view" width="320"></p>

The screenshots were captured from the running app by an automated headless-Chrome script, which also served as an end-to-end smoke test.

## API reference

All endpoints are under `/api`. Every endpoint except register, login and health requires `Authorization: Bearer <token>`.

| Method | Path | Who | Success | Notable errors |
| --- | --- | --- | --- | --- |
| POST | `/auth/register` | public | 201 `{ token, user }` | 400 validation, 409 `EMAIL_TAKEN` |
| POST | `/auth/login` | public | 200 `{ token, user }` | 400 validation, 401 `INVALID_CREDENTIALS` |
| GET | `/events` | user | 200 upcoming events, soonest first | 401 |
| GET | `/events/search` | user | 200 matching events | 400 invalid filter |
| POST | `/events` | admin | 201 event | 400, 403, 409 `DUPLICATE_EVENT_CODE` |
| PUT | `/events/:id` | admin | 200 event (partial update) | 400, 403, 404, 409 `DUPLICATE_EVENT_CODE` |
| DELETE | `/events/:id` | admin | 204 | 403, 404 |
| POST | `/events/:id/book` | user | 201 booking, body `{ "tickets": 2 }` | 400 ticket count, 404, 409 `INSUFFICIENT_SEATS` / `EVENT_STARTED` |
| POST | `/events/:id/add-seats` | admin | 200 event, body `{ "seats": 50 }` | 400, 403, 404 |
| GET | `/bookings/me` | user | 200 the caller's bookings, newest first | 401 |
| POST | `/bookings/:id/cancel` | booking owner | 200 booking | 403 not yours, 404, 409 `BOOKING_ALREADY_CANCELLED` / `EVENT_STARTED` |
| GET | `/health` | public | 200 | |

**Search parameters** (all optional, combined with AND): `name` and `venue` (case-insensitive substring), `category`, `from` and `to` (`YYYY-MM-DD` or an ISO timestamp, inclusive; a date-only `to` covers the whole day), `minPrice` and `maxPrice` (inclusive). Without `from`, only upcoming events are returned.

**Event:** `{ id, code, name, venue, category, startsAt, price, seatsAvailable, createdAt, updatedAt }`. Categories: `concert`, `conference`, `sports`, `theatre`, `comedy`, `other`. `startsAt` must be an ISO-8601 timestamp with a time zone.

**Booking:** `{ id, userId, eventId, tickets, unitPrice, totalPrice, status, bookedAt, cancelledAt, cancellable, event: { id, code, name, venue, category, startsAt } }`.

**Errors** always have the same shape, so clients can branch on `code` and show `message`:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Tickets must be a whole number of at least 1",
             "details": [{ "field": "tickets", "message": "Tickets must be a whole number of at least 1" }] } }
```

## Business rules and where they live

| Rule (from the brief) | Enforced in | Specified by |
| --- | --- | --- |
| Unique event code on create **and** update (case-insensitive) | `EventService.assertCodeAvailable` plus a `UNIQUE COLLATE NOCASE` column; a race maps to the same 409 | `events.create`, `events.manage`, `unit/races` |
| Ticket count is a whole number of at least 1 | `bookTicketsSchema` (zod) | `bookings.book` "ticket count rule" |
| Tickets cannot exceed seats available, and seats stay unchanged on rejection | `BookingService.book` plus an atomic `UPDATE … WHERE seats_available >= ?` | `bookings.book`, `unit/races` |
| Events that have started cannot be booked | `BookingService.book` (`hasStarted`) | `bookings.book` "no past events rule" |
| Booking record: user, event, tickets, total (price at booking time × tickets), booked-at, status | `bookings` table, which stores `unit_price_cents` and `total_price_cents` | `bookings.book` |
| Only the owner can cancel, only before the event starts, never twice; tickets go back to seats | `BookingService.cancel`, in a transaction; `markCancelled` only updates confirmed rows | `bookings.cancel`, `unit/races` |
| Admin-only endpoints | `requireAdmin` middleware | `events.create`, `events.manage`, `events.addSeats` |

## Architecture

```
backend/src
├── app.ts               HTTP composition: middleware, routers, error handling
├── container.ts         Domain composition root: repositories → services (shared by app, seed script and tests)
├── clock.ts             Injectable "now" (FakeClock in tests)
├── config.ts            Env → typed config
├── errors.ts            AppError hierarchy → consistent JSON errors
├── db/                  node:sqlite connection, schema, transactions, constraint helpers
├── http/                authenticate/requireAdmin, error handler, zod parsing, id params
└── modules/
    ├── auth/            AuthService, JWT TokenService, bcrypt PasswordHasher, routes, schemas
    ├── users/           UserRepository, User types
    ├── events/          EventService, EventRepository, routes, schemas
    └── bookings/        BookingService, BookingRepository, routes, schemas

frontend/src
├── api/                 fetch client (ApiError, session expiry), typed endpoints, types
├── auth/                AuthContext, route guards
├── components/          EventCard, BookingDialog, EventFilters, EventForm, Modal, Toast, …
├── pages/               Events, My bookings, Login, Register, admin/AdminEventsPage, 404
├── hooks/useAsync.ts    Loading/error state with stale-response protection
└── lib/                 Pure rules and formatting (getBookability, seatsLabel, dates, prices)
```

Each module is layered **routes → service → repository**:
- **Routes** parse and validate HTTP input (zod) and map results to response objects (DTOs).
- **Services** hold the business rules and depend on small interfaces: `Clock`, `PasswordHasher`, `TokenService` and a `TransactionRunner`. This is the dependency-inversion principle, and it is how the tests swap in a fake clock and simulate races.
- **Repositories** are the only code that knows SQL.

## Design decisions and trade-offs

- **SQLite via `node:sqlite`.** This meets the brief's "real database, not in-memory" requirement with zero setup: the API creates `data/event-booking.db` on first start. The repository layer keeps SQL isolated, so moving to PostgreSQL would only touch `db/` and the repositories.
- **Money in integer cents.** Prices are stored as `price_cents` and totals are computed in cents, so ₹0.10 × 3 is exactly ₹0.30. The API speaks decimal amounts.
- **No overselling under concurrency.** Seats are taken with a single conditional `UPDATE … SET seats_available = seats_available - n WHERE seats_available >= n` inside a transaction. Cancellation uses `UPDATE … WHERE status = 'confirmed'`, so a booking can't be cancelled twice even by parallel requests.
- **Price at booking time.** Each booking stores the unit price it was sold at. Later price changes don't alter existing bookings.
- **Admins are provisioned, not self-registered.** Registration always creates a `user`. `npm run seed` creates (or promotes) the admin from `ADMIN_*` environment variables, which keeps privilege escalation out of the public API.
- **"Upcoming" means start time is in the future.** An event becomes unbookable the moment it starts. Search returns upcoming events by default, and an explicit `from` date allows looking back.
- **Deleting an event deletes its bookings** (`ON DELETE CASCADE`). This is simple and consistent for a kata. A production system would more likely mark the event "cancelled" and notify or refund ticket holders.
- **403 vs 404 when cancelling someone else's booking.** The brief says only the owner may cancel, so the API answers an explicit 403. Hiding existence behind a 404 would be a reasonable alternative.
- **Login doesn't reveal whether an email exists.** An unknown email and a wrong password both return the same 401.
- **JWT in localStorage.** This keeps the SPA simple. The trade-off is XSS exposure compared with an httpOnly cookie, which is acceptable for this scope; React escapes output and there is no HTML injection.
- **Time zones.** The API stores and exchanges UTC ISO timestamps. The UI converts to and from the browser's local time (datetime inputs, date-range filters, display).

## How the project was built (TDD and commit history)

The history follows **Red → Green → Refactor**, and you can read it with `git log --oneline --reverse`:

- `test: … (red)` commits add specs that were **run and seen failing** before being committed. The commit message records how many failed and why.
- `feat: … (green)` commits add the smallest implementation that makes them pass.
- `refactor: …` commits restructure code (for example, extracting the service container) with all specs still green.
- A few `test: …` commits **without** "(red)" are hardening specs added after a feature (persistence, JWT edge cases, race conditions). They are labelled that way on purpose.

## My AI Usage

### Tools used

- **Claude Code** (Anthropic's agentic coding assistant), running the **Claude Opus 5.5** model, used through the VS Code extension. It was the only AI tool used for this assessment.

### How it was used

- I gave Claude Code the assessment PDF and this (empty) repository and asked it to complete the kata.
- Claude Code chose the stack from the options the brief allows. It designed the architecture and generated the backend, frontend, tests, seed data, the screenshot and test-report scripts, and the first draft of this README.
- It followed the TDD workflow the brief asks for. For every feature it wrote the specs first, ran them to confirm they failed, committed (red), implemented until they passed, committed (green), and refactored in separate commits.
- It ran the full stack locally (seeded database + API + Vite) and drove it with headless Chrome to smoke-test the main flows and capture the screenshots in this README.
- It handled debugging along the way. Examples include adapting component classes to Tailwind v4's `@utility` rules, and tracking down an unhandled-rejection quirk with per-mock `mockReset()` in Vitest 5. Both are explained in the relevant commit messages.
- **Every commit** includes the trailer `Co-authored-by: Claude Opus 5.5 <noreply@anthropic.com>`, and each commit message says what the AI did in that step.
- The complete, unedited chat history of the session is in the [`prompts/`](prompts/) folder.

### Reflection

> **TODO (Raj): write this section in your own words before submitting.** For example: what you reviewed, questioned or changed in the AI's output; where it saved you time and where you had to steer it; what you'd do differently; and how you'd use AI on a real team. (Claude drafted the factual parts above. This part should be your own reflection.)
