import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { openDatabase, withTransaction } from '../../src/db/database.js';
import { isUniqueViolation } from '../../src/db/sqliteErrors.js';

describe('openDatabase', () => {
  let dir: string | undefined;
  afterEach(() => {
    if (dir) rmSync(dir, { recursive: true, force: true });
  });

  it('creates a file-backed database (and its folder) with the schema applied', () => {
    dir = mkdtempSync(join(tmpdir(), 'event-booking-'));
    const path = join(dir, 'nested', 'app.db');

    const db = openDatabase(path);
    const tables = db.prepare(`SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name`).all();
    db.close();

    expect(existsSync(path)).toBe(true);
    expect(tables.map((t) => t.name)).toEqual(expect.arrayContaining(['bookings', 'events', 'users']));
  });

  it('can be reopened: the schema statements are idempotent and data survives', () => {
    dir = mkdtempSync(join(tmpdir(), 'event-booking-'));
    const path = join(dir, 'app.db');
    const first = openDatabase(path);
    first
      .prepare(`INSERT INTO users (name, email, password_hash, role, created_at) VALUES ('A', 'a@x.io', 'h', 'user', 'now')`)
      .run();
    first.close();

    const second = openDatabase(path);
    const { count } = second.prepare('SELECT COUNT(*) AS count FROM users').get() as { count: number };
    second.close();
    expect(count).toBe(1);
  });
});

describe('withTransaction', () => {
  const insertUser = (db: ReturnType<typeof openDatabase>, email: string) =>
    db
      .prepare(`INSERT INTO users (name, email, password_hash, role, created_at) VALUES ('A', ?, 'h', 'user', 'now')`)
      .run(email);

  it('commits all writes when the work succeeds', () => {
    const db = openDatabase(':memory:');
    withTransaction(db, () => {
      insertUser(db, 'one@x.io');
      insertUser(db, 'two@x.io');
    });
    expect((db.prepare('SELECT COUNT(*) AS c FROM users').get() as { c: number }).c).toBe(2);
  });

  it('rolls back every write when the work throws', () => {
    const db = openDatabase(':memory:');
    expect(() =>
      withTransaction(db, () => {
        insertUser(db, 'one@x.io');
        throw new Error('boom');
      }),
    ).toThrow('boom');
    expect((db.prepare('SELECT COUNT(*) AS c FROM users').get() as { c: number }).c).toBe(0);
  });
});

describe('isUniqueViolation', () => {
  it('recognises a UNIQUE constraint failure and nothing else', () => {
    const db = openDatabase(':memory:');
    const insert = () =>
      db
        .prepare(`INSERT INTO users (name, email, password_hash, role, created_at) VALUES ('A', 'dup@x.io', 'h', 'user', 'now')`)
        .run();
    insert();

    let uniqueError: unknown;
    try {
      insert();
    } catch (error) {
      uniqueError = error;
    }
    expect(isUniqueViolation(uniqueError)).toBe(true);
    expect(isUniqueViolation(new Error('other'))).toBe(false);
    expect(isUniqueViolation(null)).toBe(false);
  });
});
