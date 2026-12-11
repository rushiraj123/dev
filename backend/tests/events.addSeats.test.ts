import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { adminToken, createEvent, userToken } from './helpers/fixtures.js';
import { buildTestApp, type TestContext } from './helpers/testApp.js';

describe('POST /api/events/:id/add-seats', () => {
  let ctx: TestContext;
  let admin: string;
  let event: Record<string, any>;

  beforeEach(async () => {
    ctx = buildTestApp();
    admin = await adminToken(ctx);
    event = await createEvent(ctx, admin, { seatsAvailable: 10 });
  });

  const addSeats = (body: unknown, token: string | null = admin, id: number | string = event.id) => {
    const req = request(ctx.app).post(`/api/events/${id}/add-seats`);
    if (token) req.set('Authorization', `Bearer ${token}`);
    return req.send(body as object);
  };

  it('requires authentication (401) and the admin role (403)', async () => {
    expect((await addSeats({ seats: 5 }, null)).status).toBe(401);
    expect((await addSeats({ seats: 5 }, await userToken(ctx))).status).toBe(403);
  });

  it('adds the seats and returns the updated event', async () => {
    const res = await addSeats({ seats: 50 });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: event.id, seatsAvailable: 60 });
  });

  it('can reopen a sold-out event for booking', async () => {
    const user = await userToken(ctx);
    await request(ctx.app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${user}`)
      .send({ tickets: 10 })
      .expect(201);

    const res = await addSeats({ seats: 5 });
    expect(res.body.seatsAvailable).toBe(5);

    await request(ctx.app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${user}`)
      .send({ tickets: 5 })
      .expect(201);
  });

  it.each([
    ['zero', { seats: 0 }],
    ['negative', { seats: -10 }],
    ['fractional', { seats: 2.5 }],
    ['text', { seats: 'ten' }],
    ['missing', {}],
  ])('rejects a %s seat count with 400', async (_label, body) => {
    const res = await addSeats(body);

    expect(res.status).toBe(400);
    expect(res.body.error.details).toEqual(expect.arrayContaining([expect.objectContaining({ field: 'seats' })]));
  });

  it('returns 404 for an unknown event', async () => {
    expect((await addSeats({ seats: 5 }, admin, 9999)).status).toBe(404);
  });
});
