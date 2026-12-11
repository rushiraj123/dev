import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { adminToken, eventPayload, userToken } from './helpers/fixtures.js';
import { buildTestApp, type TestContext } from './helpers/testApp.js';

describe('POST /api/events', () => {
  let ctx: TestContext;
  let admin: string;

  beforeEach(async () => {
    ctx = buildTestApp();
    admin = await adminToken(ctx);
  });

  const post = (token: string | null, body: Record<string, unknown>) => {
    const req = request(ctx.app).post('/api/events');
    if (token) req.set('Authorization', `Bearer ${token}`);
    return req.send(body);
  };

  describe('authentication & authorisation', () => {
    it('rejects requests without a token (401)', async () => {
      const res = await post(null, eventPayload());
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('rejects a tampered or invalid token (401)', async () => {
      const res = await post('not-a-real-token', eventPayload());
      expect(res.status).toBe(401);
    });

    it('rejects a token whose user no longer exists (401)', async () => {
      const token = await userToken(ctx);
      ctx.db.exec('DELETE FROM users');
      const res = await post(token, eventPayload());
      expect(res.status).toBe(401);
    });

    it('rejects non-admin users (403)', async () => {
      const res = await post(await userToken(ctx), eventPayload());
      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('FORBIDDEN');
    });
  });

  it('lets an admin create an event with every required attribute', async () => {
    const res = await post(admin, eventPayload({ code: 'ROCK-2030' }));

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      id: expect.any(Number),
      code: 'ROCK-2030',
      name: 'Rock Night',
      venue: 'City Arena',
      category: 'concert',
      startsAt: '2030-02-01T19:00:00.000Z',
      price: 49.99,
      seatsAvailable: 100,
    });
  });

  it('normalises the event code to upper case and the date to ISO UTC', async () => {
    const res = await post(admin, eventPayload({ code: ' jazz-01 ', startsAt: '2030-02-01T20:30:00+05:30' }));

    expect(res.status).toBe(201);
    expect(res.body.code).toBe('JAZZ-01');
    expect(res.body.startsAt).toBe('2030-02-01T15:00:00.000Z');
  });

  it('rejects a duplicate event code with a clear 409 error (case-insensitive)', async () => {
    await post(admin, eventPayload({ code: 'DUP-1' })).expect(201);
    const res = await post(admin, eventPayload({ code: 'dup-1' }));

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('DUPLICATE_EVENT_CODE');
    expect(res.body.error.message).toMatch(/DUP-1/);
  });

  it.each([
    ['missing name', { name: undefined }, 'name'],
    ['missing venue', { venue: '' }, 'venue'],
    ['unknown category', { category: 'circus' }, 'category'],
    ['invalid code characters', { code: 'bad code!' }, 'code'],
    ['unparseable date', { startsAt: 'next friday' }, 'startsAt'],
    ['date in the past', { startsAt: '2029-12-31T00:00:00.000Z' }, 'startsAt'],
    ['negative price', { price: -1 }, 'price'],
    ['price with more than 2 decimals', { price: 10.999 }, 'price'],
    ['price given as text', { price: '10' }, 'price'],
    ['negative seats', { seatsAvailable: -5 }, 'seatsAvailable'],
    ['fractional seats', { seatsAvailable: 2.5 }, 'seatsAvailable'],
  ])('rejects %s (400)', async (_label, overrides, field) => {
    const res = await post(admin, eventPayload(overrides));

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details).toEqual(expect.arrayContaining([expect.objectContaining({ field })]));
  });
});
