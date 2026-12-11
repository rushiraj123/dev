import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { adminToken, createEvent, userToken } from './helpers/fixtures.js';
import { buildTestApp, type TestContext } from './helpers/testApp.js';

describe('POST /api/bookings/:id/cancel', () => {
  let ctx: TestContext;
  let admin: string;
  let owner: string;
  let event: Record<string, any>;
  let booking: Record<string, any>;

  beforeEach(async () => {
    ctx = buildTestApp(); // clock: 2030-01-01T10:00Z
    admin = await adminToken(ctx);
    owner = await userToken(ctx, 'Owner');
    event = await createEvent(ctx, admin, { seatsAvailable: 10, startsAt: '2030-01-05T19:00:00.000Z' });
    const res = await request(ctx.app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${owner}`)
      .send({ tickets: 4 })
      .expect(201);
    booking = res.body;
  });

  const cancel = (token: string | null, id: number | string = booking.id) => {
    const req = request(ctx.app).post(`/api/bookings/${id}/cancel`);
    if (token) req.set('Authorization', `Bearer ${token}`);
    return req.send();
  };
  const seatsLeft = async () => {
    const res = await request(ctx.app)
      .get('/api/events/search')
      .query({ from: '2000-01-01' })
      .set('Authorization', `Bearer ${admin}`);
    return res.body[0].seatsAvailable as number;
  };

  it('requires authentication', async () => {
    expect((await cancel(null)).status).toBe(401);
  });

  it('cancels the booking and returns its tickets to the seats available', async () => {
    expect(await seatsLeft()).toBe(6);
    ctx.clock.set('2030-01-03T08:00:00.000Z');

    const res = await cancel(owner);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      id: booking.id,
      status: 'cancelled',
      cancelledAt: '2030-01-03T08:00:00.000Z',
      cancellable: false,
      tickets: 4,
    });
    expect(await seatsLeft()).toBe(10);
  });

  it('shows the cancelled status in "my bookings"', async () => {
    await cancel(owner).expect(200);
    const res = await request(ctx.app).get('/api/bookings/me').set('Authorization', `Bearer ${owner}`);
    expect(res.body[0]).toMatchObject({ id: booking.id, status: 'cancelled', cancellable: false });
  });

  it('cannot be cancelled twice (409) and seats are only returned once', async () => {
    await cancel(owner).expect(200);
    const res = await cancel(owner);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('BOOKING_ALREADY_CANCELLED');
    expect(await seatsLeft()).toBe(10);
  });

  it('only the user who made the booking can cancel it (403), not other users or admins', async () => {
    const other = await userToken(ctx, 'Someone Else');

    for (const token of [other, admin]) {
      const res = await cancel(token);
      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('FORBIDDEN');
    }
    expect(await seatsLeft()).toBe(6);
  });

  it('cannot be cancelled once the event has started (409)', async () => {
    ctx.clock.set('2030-01-05T19:00:00.000Z');
    const res = await cancel(owner);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_STARTED');
    expect(await seatsLeft()).toBe(6);
  });

  it('returns 404 for an unknown booking', async () => {
    expect((await cancel(owner, 9999)).status).toBe(404);
    expect((await cancel(owner, 'abc')).status).toBe(404);
  });
});
