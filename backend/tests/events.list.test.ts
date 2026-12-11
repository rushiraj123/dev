import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { adminToken, createEvent, userToken } from './helpers/fixtures.js';
import { buildTestApp, type TestContext } from './helpers/testApp.js';

describe('GET /api/events', () => {
  let ctx: TestContext;
  let admin: string;
  let user: string;

  beforeEach(async () => {
    ctx = buildTestApp(); // clock: 2030-01-01T10:00Z
    admin = await adminToken(ctx);
    user = await userToken(ctx);
  });

  it('requires authentication', async () => {
    const res = await request(ctx.app).get('/api/events');
    expect(res.status).toBe(401);
  });

  it('returns an empty list when there are no events', async () => {
    const res = await request(ctx.app).get('/api/events').set('Authorization', `Bearer ${user}`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('lists upcoming events, soonest first, for any logged-in user', async () => {
    await createEvent(ctx, admin, { code: 'LATER', startsAt: '2030-03-01T18:00:00.000Z' });
    await createEvent(ctx, admin, { code: 'SOONER', startsAt: '2030-01-02T18:00:00.000Z' });

    const res = await request(ctx.app).get('/api/events').set('Authorization', `Bearer ${user}`);

    expect(res.status).toBe(200);
    expect(res.body.map((e: { code: string }) => e.code)).toEqual(['SOONER', 'LATER']);
    expect(res.body[0]).toMatchObject({ price: 49.99, seatsAvailable: 100, category: 'concert' });
  });

  it('leaves out events that have already started', async () => {
    await createEvent(ctx, admin, { code: 'TODAY', startsAt: '2030-01-01T12:00:00.000Z' });
    await createEvent(ctx, admin, { code: 'TOMORROW', startsAt: '2030-01-02T12:00:00.000Z' });
    ctx.clock.set('2030-01-01T12:00:00.000Z'); // TODAY starts right now

    const res = await request(ctx.app).get('/api/events').set('Authorization', `Bearer ${user}`);

    expect(res.body.map((e: { code: string }) => e.code)).toEqual(['TOMORROW']);
  });

  it('still lists sold-out upcoming events (the UI shows them as sold out)', async () => {
    await createEvent(ctx, admin, { code: 'SOLDOUT', seatsAvailable: 0 });

    const res = await request(ctx.app).get('/api/events').set('Authorization', `Bearer ${user}`);

    expect(res.body).toHaveLength(1);
    expect(res.body[0].seatsAvailable).toBe(0);
  });
});
