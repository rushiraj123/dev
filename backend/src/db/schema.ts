/**
 * Database schema. Statements are idempotent (IF NOT EXISTS) so they can be
 * applied on every start-up.
 */
export const SCHEMA_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS users (
     id            INTEGER PRIMARY KEY AUTOINCREMENT,
     name          TEXT    NOT NULL,
     email         TEXT    NOT NULL UNIQUE COLLATE NOCASE,
     password_hash TEXT    NOT NULL,
     role          TEXT    NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
     created_at    TEXT    NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS events (
     id              INTEGER PRIMARY KEY AUTOINCREMENT,
     code            TEXT    NOT NULL UNIQUE COLLATE NOCASE,
     name            TEXT    NOT NULL,
     venue           TEXT    NOT NULL,
     category        TEXT    NOT NULL,
     starts_at       TEXT    NOT NULL,                                     -- ISO-8601, UTC
     price_cents     INTEGER NOT NULL CHECK (price_cents >= 0),            -- money as integer minor units
     seats_available INTEGER NOT NULL CHECK (seats_available >= 0),
     created_at      TEXT    NOT NULL,
     updated_at      TEXT    NOT NULL
   )`,
  `CREATE INDEX IF NOT EXISTS idx_events_starts_at ON events (starts_at)`,
  // Deleting an event (or user) removes its bookings with it; see README "Design decisions".
  `CREATE TABLE IF NOT EXISTS bookings (
     id                INTEGER PRIMARY KEY AUTOINCREMENT,
     user_id           INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
     event_id          INTEGER NOT NULL REFERENCES events (id) ON DELETE CASCADE,
     tickets           INTEGER NOT NULL CHECK (tickets >= 1),
     unit_price_cents  INTEGER NOT NULL CHECK (unit_price_cents >= 0),   -- ticket price at time of booking
     total_price_cents INTEGER NOT NULL CHECK (total_price_cents >= 0),
     status            TEXT    NOT NULL CHECK (status IN ('confirmed', 'cancelled')),
     booked_at         TEXT    NOT NULL,
     cancelled_at      TEXT
   )`,
  `CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings (user_id)`,
  `CREATE INDEX IF NOT EXISTS idx_bookings_event ON bookings (event_id)`,
];
