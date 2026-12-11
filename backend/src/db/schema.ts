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
];
