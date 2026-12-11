import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { adminToken, createEvent, userToken } from './helpers/fixtures.js';
import { buildTestApp, type TestContext } from './helpers/testApp.js';

describe('GET /api/bookings/me', () => {
  let ctx: TestContext;
  let admin: string;
  let alice: string;
  let bob: string;

  beforeEach(async () => {
    ctx = buildTestApp(); // clock: 2030-01-01T10:00Z
    admin = await adminToken(ctx);
    alice = await userToken(ctx, 'Alice');
    bob = await userToken(ctx, 'Bob');
  });

  const book = (token: string, eventId: number, tickets: number) =>
    request(ctx.app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send({ tickets })
      .expect(201);
  const mine = (token: string) => request(ctx.app).get('/api/bookings/me').set('Authorization', `Bearer ${token}`);

  it('requires authentication', async () => {
    expect((await request(ctx.app).get('/api/bookings/me')).status).toBe(401);
  });

  it('returns an empty list for a user without bookings', async () => {
    const res = await mine(alice);
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it("returns only the logged-in user's bookings, newest first, with event details", async () => {
    const gig = await createEvent(ctx, admin, { code: 'GIG', name: 'The Gig', price: 20 });
    const play = await createEvent(ctx, admin, { code: 'PLAY', name: 'The Play', price: 35 });

    await book(alice, gig.id, 2);
    ctx.clock.set('2030-01-01T11:00:00.000Z');
    await book(alice, play.id, 1);
    await book(bob, gig.id, 4);

    const res = await mine(alice);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.body[0]).toMatchObject({
      tickets: 1,
      totalPrice: 35,
      status: 'confirmed',
      bookedAt: '2030-01-01T11:00:00.000Z',
      cancellable: true,
      event: { id: play.id, code: 'PLAY', name: 'The Play', venue: play.venue, startsAt: play.startsAt },
    });
    expect(res.body[1]).toMatchObject({ tickets: 2, totalPrice: 40, event: { code: 'GIG' } });
  });

  it('marks bookings for events that have started as not cancellable', async () => {
    const gig = await createEvent(ctx, admin, { startsAt: '2030-01-02T18:00:00.000Z' });
    await book(alice, gig.id, 1);
    ctx.clock.set('2030-01-02T18:30:00.000Z');

    const res = await mine(alice);
    expect(res.body[0]).toMatchObject({ status: 'confirmed', cancellable: false });
  });

  it("removes an event's bookings when the event is deleted", async () => {
    const gig = await createEvent(ctx, admin);
    await book(alice, gig.id, 1);
    await request(ctx.app).delete(`/api/events/${gig.id}`).set('Authorization', `Bearer ${admin}`).expect(204);

    expect((await mine(alice)).body).toEqual([]);
  });
});
