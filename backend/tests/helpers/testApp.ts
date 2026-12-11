import type { Express } from 'express';
import { createApp } from '../../src/app.js';
import type { Clock } from '../../src/clock.js';
import { openDatabase, type Database } from '../../src/db/database.js';

/** A clock the tests can move forward/backward explicitly. */
export class FakeClock implements Clock {
  constructor(private current: Date = new Date('2030-01-01T10:00:00.000Z')) {}
  now(): Date {
    return new Date(this.current);
  }
  set(iso: string): void {
    this.current = new Date(iso);
  }
}

export interface TestContext {
  app: Express;
  db: Database;
  clock: FakeClock;
}

/** Builds an app backed by a fresh in-memory SQLite database. */
export function buildTestApp(): TestContext {
  const db = openDatabase(':memory:');
  const clock = new FakeClock();
  const app = createApp({ db, clock, jwtSecret: 'test-secret', bcryptRounds: 4 });
  return { app, db, clock };
}
