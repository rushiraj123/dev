import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { adminToken, createEvent, userToken } from './helpers/fixtures.js';
import { buildTestApp, type TestContext } from './helpers/testApp.js';

describe('GET /api/events/search', () => {
  let ctx: TestContext;
  let user: string;

  beforeEach(async () => {
    ctx = buildTestApp(); // clock: 2030-01-01T10:00Z
    const admin = await adminToken(ctx);
    user = await userToken(ctx);

    await createEvent(ctx, admin, {
      code: 'ROCK',
      name: 'Rock Night',
      venue: 'City Arena',
      category: 'concert',
      startsAt: '2030-01-10T19:00:00.000Z',
      price: 50,
    });
    await createEvent(ctx, admin, {
      code: 'JSCONF',
      name: 'JS Conf 2030',
      venue: 'Convention Centre',
      category: 'conference',
      startsAt: '2030-02-15T09:00:00.000Z',
      price: 300,
    });
    await createEvent(ctx, admin, {
      code: 'DERBY',
      name: 'City Derby',
      venue: 'National Stadium',
      category: 'sports',
      startsAt: '2030-03-20T15:00:00.000Z',
      price: 80,
    });
    await createEvent(ctx, admin, {
      code: 'HAMLET',
      name: 'Hamlet (100% uncut)',
      venue: 'Royal Theatre',
      category: 'theatre',
      startsAt: '2030-01-05T19:30:00.000Z',
      price: 120.5,
    });
  });

  const search = (query: Record<string, string>) =>
    request(ctx.app).get('/api/events/search').query(query).set('Authorization', `Bearer ${user}`);
  const codes = (body: Array<{ code: string }>) => body.map((e) => e.code);

  it('requires authentication', async () => {
    const res = await request(ctx.app).get('/api/events/search').query({ name: 'rock' });
    expect(res.status).toBe(401);
  });

  it('with no filters returns all upcoming events, soonest first', async () => {
    const res = await search({});
    expect(res.status).toBe(200);
    expect(codes(res.body)).toEqual(['HAMLET', 'ROCK', 'JSCONF', 'DERBY']);
  });

  it('matches part of the name, ignoring case', async () => {
    const res = await search({ name: 'roCK' });
    expect(codes(res.body)).toEqual(['ROCK']);
  });

  it('matches part of the venue, ignoring case', async () => {
    const res = await search({ venue: 'city' });
    expect(codes(res.body)).toEqual(['ROCK']);
  });

  it('treats % and _ in the search text literally', async () => {
    const res = await search({ name: '100%' });
    expect(codes(res.body)).toEqual(['HAMLET']);
    const none = await search({ name: '%' });
    expect(codes(none.body)).toEqual(['HAMLET']);
  });

  it('filters by exact category', async () => {
    const res = await search({ category: 'sports' });
    expect(codes(res.body)).toEqual(['DERBY']);
  });

  it('filters by an inclusive date range; a date-only "to" covers that whole day (UTC)', async () => {
    const res = await search({ from: '2030-01-06', to: '2030-02-15' });
    expect(codes(res.body)).toEqual(['ROCK', 'JSCONF']);
  });

  it('accepts full ISO timestamps for the date range', async () => {
    const res = await search({ from: '2030-01-10T19:00:00.000Z', to: '2030-01-10T19:00:00.000Z' });
    expect(codes(res.body)).toEqual(['ROCK']);
  });

  it('filters by an inclusive price range', async () => {
    const res = await search({ minPrice: '80', maxPrice: '120.50' });
    expect(codes(res.body)).toEqual(['HAMLET', 'DERBY']);
  });

  it('combines filters with AND', async () => {
    const res = await search({ name: 'city', category: 'sports', maxPrice: '100' });
    expect(codes(res.body)).toEqual(['DERBY']);
  });

  it('ignores empty filter values', async () => {
    const res = await search({ name: '', category: '', minPrice: '' });
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(4);
  });

  it('only returns upcoming events unless an explicit "from" reaches into the past', async () => {
    ctx.clock.set('2030-01-08T00:00:00.000Z'); // HAMLET has now started
    const upcoming = await search({});
    expect(codes(upcoming.body)).toEqual(['ROCK', 'JSCONF', 'DERBY']);

    const withPast = await search({ from: '2030-01-01' });
    expect(codes(withPast.body)).toEqual(['HAMLET', 'ROCK', 'JSCONF', 'DERBY']);
  });

  it.each([
    ['an unknown category', { category: 'circus' }, 'category'],
    ['a non-numeric price', { minPrice: 'cheap' }, 'minPrice'],
    ['a negative price', { maxPrice: '-5' }, 'maxPrice'],
    ['an invalid date', { from: '31/12/2030' }, 'from'],
    ['minPrice greater than maxPrice', { minPrice: '100', maxPrice: '10' }, 'minPrice'],
    ['from after to', { from: '2030-03-01', to: '2030-02-01' }, 'from'],
  ])('rejects %s with 400', async (_label, query, field) => {
    const res = await search(query);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details).toEqual(expect.arrayContaining([expect.objectContaining({ field })]));
  });
});
