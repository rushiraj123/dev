import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { SCHEMA_STATEMENTS } from './schema.js';

export type Database = DatabaseSync;

/**
 * Opens (or creates) the SQLite database at `path` and applies the schema.
 * `:memory:` is accepted so tests can run against a fresh, isolated database.
 */
export function openDatabase(path: string): Database {
  if (path !== ':memory:') {
    mkdirSync(dirname(path), { recursive: true });
  }
  const db = new DatabaseSync(path);
  db.exec('PRAGMA foreign_keys = ON');
  if (path !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL');
  }
  for (const statement of SCHEMA_STATEMENTS) {
    db.exec(statement);
  }
  return db;
}

/**
 * Runs `work` inside a write transaction. Everything is committed together or,
 * if `work` throws, rolled back together.
 */
export function withTransaction<T>(db: Database, work: () => T): T {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = work();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}
