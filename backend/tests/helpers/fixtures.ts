import request from 'supertest';
import type { TestContext } from './testApp.js';

let sequence = 0;

/** Registers a regular user and returns their bearer token. */
export async function userToken(ctx: TestContext, name = 'Test User'): Promise<string> {
  sequence += 1;
  const res = await request(ctx.app)
    .post('/api/auth/register')
    .send({ name, email: `user${sequence}@example.com`, password: 'password123' })
    .expect(201);
  return res.body.token as string;
}

/** Registers a user, promotes them to admin directly in the DB, and returns their token. */
export async function adminToken(ctx: TestContext): Promise<string> {
  sequence += 1;
  const email = `admin${sequence}@example.com`;
  await request(ctx.app)
    .post('/api/auth/register')
    .send({ name: 'Admin', email, password: 'password123' })
    .expect(201);
  ctx.db.prepare(`UPDATE users SET role = 'admin' WHERE email = ?`).run(email);
  const res = await request(ctx.app).post('/api/auth/login').send({ email, password: 'password123' }).expect(200);
  return res.body.token as string;
}

/** A valid event payload, relative to the FakeClock default of 2030-01-01T10:00Z. */
export function eventPayload(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  sequence += 1;
  return {
    code: `EVT-${sequence}`,
    name: 'Rock Night',
    venue: 'City Arena',
    category: 'concert',
    startsAt: '2030-02-01T19:00:00.000Z',
    price: 49.99,
    seatsAvailable: 100,
    ...overrides,
  };
}

/** Creates an event through the API as an admin and returns the created event. */
export async function createEvent(
  ctx: TestContext,
  token: string,
  overrides: Record<string, unknown> = {},
): Promise<Record<string, any>> {
  const res = await request(ctx.app)
    .post('/api/events')
    .set('Authorization', `Bearer ${token}`)
    .send(eventPayload(overrides))
    .expect(201);
  return res.body;
}

/** Current seats available for an event, read back through the public API (includes past events). */
export async function seatsAvailable(ctx: TestContext, token: string, eventId: number): Promise<number> {
  const res = await request(ctx.app)
    .get('/api/events/search')
    .query({ from: '2000-01-01' })
    .set('Authorization', `Bearer ${token}`)
    .expect(200);
  const event = (res.body as Array<{ id: number; seatsAvailable: number }>).find((e) => e.id === eventId);
  if (!event) throw new Error(`Event ${eventId} not found`);
  return event.seatsAvailable;
}
