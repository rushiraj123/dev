import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { adminToken, createEvent, userToken } from './helpers/fixtures.js';
import { buildTestApp, type TestContext } from './helpers/testApp.js';

describe('POST /api/events/:id/book', () => {
  let ctx: TestContext;
  let admin: string;
  let user: string;
  let event: Record<string, any>;

  beforeEach(async () => {
    ctx = buildTestApp(); // clock: 2030-01-01T10:00Z
    admin = await adminToken(ctx);
    user = await userToken(ctx, 'Booker');
    event = await createEvent(ctx, admin, {
      code: 'GIG',
      price: 49.99,
      seatsAvailable: 10,
      startsAt: '2030-01-05T19:00:00.000Z',
    });
  });

  const book = (body: unknown, eventId: number | string = event.id, token: string | null = user) => {
    const req = request(ctx.app).post(`/api/events/${eventId}/book`);
    if (token) req.set('Authorization', `Bearer ${token}`);
    return req.send(body as object);
  };

  const seatsLeft = async () => {
    const res = await request(ctx.app)
      .get('/api/events/search')
      .query({ from: '2000-01-01' })
      .set('Authorization', `Bearer ${admin}`);
    return res.body.find((e: { id: number }) => e.id === event.id).seatsAvailable as number;
  };

  it('requires authentication', async () => {
    expect((await book({ tickets: 1 }, event.id, null)).status).toBe(401);
  });

  it('books tickets, returns the booking and reduces seats available by that amount', async () => {
    const res = await book({ tickets: 2 });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      id: expect.any(Number),
      eventId: event.id,
      tickets: 2,
      unitPrice: 49.99,
      totalPrice: 99.98,
      status: 'confirmed',
      bookedAt: '2030-01-01T10:00:00.000Z',
      cancelledAt: null,
      cancellable: true,
      event: { id: event.id, code: 'GIG', name: event.name, venue: event.venue },
    });
    expect(await seatsLeft()).toBe(8);
  });

  it('stores the booking with user, event, tickets, total price, time and status', async () => {
    const res = await book({ tickets: 3 });

    const row = ctx.db.prepare('SELECT * FROM bookings WHERE id = ?').get(res.body.id) as Record<string, unknown>;
    expect(row).toMatchObject({
      user_id: res.body.userId,
      event_id: event.id,
      tickets: 3,
      unit_price_cents: 4999,
      total_price_cents: 14997,
      status: 'confirmed',
      booked_at: '2030-01-01T10:00:00.000Z',
    });
  });

  it('computes the total in exact cents (no floating-point drift)', async () => {
    const cheap = await createEvent(ctx, admin, { price: 0.1, seatsAvailable: 10 });
    const res = await book({ tickets: 3 }, cheap.id);
    expect(res.body.totalPrice).toBe(0.3);
  });

  it('keeps the price paid even if the event price changes later', async () => {
    const res = await book({ tickets: 2 });
    await request(ctx.app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${admin}`)
      .send({ price: 500 })
      .expect(200);

    const row = ctx.db.prepare('SELECT total_price_cents FROM bookings WHERE id = ?').get(res.body.id) as {
      total_price_cents: number;
    };
    expect(row.total_price_cents).toBe(9998);
  });

  it('allows booking every remaining seat, after which the event is sold out', async () => {
    await book({ tickets: 10 }).expect(201);
    expect(await seatsLeft()).toBe(0);

    const res = await book({ tickets: 1 });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('INSUFFICIENT_SEATS');
    expect(res.body.error.message).toMatch(/sold out/i);
  });

  describe('ticket count rule', () => {
    it.each([
      ['zero', { tickets: 0 }],
      ['negative', { tickets: -2 }],
      ['fractional', { tickets: 1.5 }],
      ['a numeric string', { tickets: '2' }],
      ['null', { tickets: null }],
      ['missing', {}],
    ])('rejects a %s ticket count with 400 and leaves seats unchanged', async (_label, body) => {
      const res = await book(body);

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(res.body.error.details).toEqual(expect.arrayContaining([expect.objectContaining({ field: 'tickets' })]));
      expect(await seatsLeft()).toBe(10);
    });

    it('rejects more tickets than seats available with a clear 409 and leaves seats unchanged', async () => {
      const res = await book({ tickets: 11 });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('INSUFFICIENT_SEATS');
      expect(res.body.error.message).toMatch(/only 10 seats/i);
      expect(await seatsLeft()).toBe(10);
    });
  });

  describe('no past events rule', () => {
    it('rejects booking an event that starts right now', async () => {
      ctx.clock.set('2030-01-05T19:00:00.000Z');
      const res = await book({ tickets: 1 });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EVENT_STARTED');
      expect(await seatsLeft()).toBe(10);
    });

    it('rejects booking an event that has already passed', async () => {
      ctx.clock.set('2030-02-01T00:00:00.000Z');
      const res = await book({ tickets: 1 });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EVENT_STARTED');
    });
  });

  it('returns 404 for an unknown event', async () => {
    expect((await book({ tickets: 1 }, 9999)).status).toBe(404);
    expect((await book({ tickets: 1 }, 'abc')).status).toBe(404);
  });

  it('lets the same user book the same event more than once', async () => {
    await book({ tickets: 1 }).expect(201);
    await book({ tickets: 1 }).expect(201);
    expect(await seatsLeft()).toBe(8);
  });
});
