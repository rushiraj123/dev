import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { adminToken, createEvent, userToken } from './helpers/fixtures.js';
import { buildTestApp, type TestContext } from './helpers/testApp.js';

describe('admin event management', () => {
  let ctx: TestContext;
  let admin: string;
  let event: Record<string, any>;

  beforeEach(async () => {
    ctx = buildTestApp(); // clock: 2030-01-01T10:00Z
    admin = await adminToken(ctx);
    event = await createEvent(ctx, admin, { code: 'ORIG-1', name: 'Original', price: 25 });
  });

  describe('PUT /api/events/:id', () => {
    const put = (token: string | null, id: number | string, body: Record<string, unknown>) => {
      const req = request(ctx.app).put(`/api/events/${id}`);
      if (token) req.set('Authorization', `Bearer ${token}`);
      return req.send(body);
    };

    it('requires authentication (401) and the admin role (403)', async () => {
      expect((await put(null, event.id, { name: 'X' })).status).toBe(401);
      expect((await put(await userToken(ctx), event.id, { name: 'X' })).status).toBe(403);
    });

    it('updates only the fields provided and returns the updated event', async () => {
      ctx.clock.set('2030-01-01T11:00:00.000Z');
      const res = await put(admin, event.id, { name: 'Renamed', price: 30.5 });

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        id: event.id,
        code: 'ORIG-1',
        name: 'Renamed',
        venue: event.venue,
        price: 30.5,
        seatsAvailable: 100,
        updatedAt: '2030-01-01T11:00:00.000Z',
      });
    });

    it('persists the change', async () => {
      await put(admin, event.id, { venue: 'New Venue', seatsAvailable: 7 }).expect(200);

      const list = await request(ctx.app).get('/api/events').set('Authorization', `Bearer ${admin}`);
      expect(list.body[0]).toMatchObject({ venue: 'New Venue', seatsAvailable: 7 });
    });

    it("rejects changing the code to another event's code (409)", async () => {
      await createEvent(ctx, admin, { code: 'TAKEN' });
      const res = await put(admin, event.id, { code: 'taken' });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('DUPLICATE_EVENT_CODE');
    });

    it('allows re-sending the event its own code', async () => {
      const res = await put(admin, event.id, { code: 'orig-1', name: 'Same code' });
      expect(res.status).toBe(200);
      expect(res.body.code).toBe('ORIG-1');
    });

    it('returns 404 for an event that does not exist', async () => {
      const res = await put(admin, 9999, { name: 'Ghost' });
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('NOT_FOUND');
    });

    it('returns 404 for a non-numeric id', async () => {
      expect((await put(admin, 'abc', { name: 'Ghost' })).status).toBe(404);
    });

    it.each([
      ['an empty body', {}, 'body'],
      ['a blank name', { name: ' ' }, 'name'],
      ['an unknown category', { category: 'circus' }, 'category'],
      ['a negative seat count', { seatsAvailable: -1 }, 'seatsAvailable'],
      ['a date in the past', { startsAt: '2029-06-01T10:00:00.000Z' }, 'startsAt'],
    ])('rejects %s (400)', async (_label, body, field) => {
      const res = await put(admin, event.id, body);
      expect(res.status).toBe(400);
      expect(res.body.error.details).toEqual(expect.arrayContaining([expect.objectContaining({ field })]));
    });
  });

  describe('DELETE /api/events/:id', () => {
    const del = (token: string | null, id: number | string) => {
      const req = request(ctx.app).delete(`/api/events/${id}`);
      if (token) req.set('Authorization', `Bearer ${token}`);
      return req;
    };

    it('requires authentication (401) and the admin role (403)', async () => {
      expect((await del(null, event.id)).status).toBe(401);
      expect((await del(await userToken(ctx), event.id)).status).toBe(403);
    });

    it('deletes the event (204) so it no longer appears in listings', async () => {
      const res = await del(admin, event.id);
      expect(res.status).toBe(204);

      const list = await request(ctx.app).get('/api/events').set('Authorization', `Bearer ${admin}`);
      expect(list.body).toEqual([]);
    });

    it('returns 404 when the event does not exist (e.g. deleted twice)', async () => {
      await del(admin, event.id).expect(204);
      const res = await del(admin, event.id);
      expect(res.status).toBe(404);
    });
  });
});
