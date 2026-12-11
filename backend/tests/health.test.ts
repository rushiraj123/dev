import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { buildTestApp } from './helpers/testApp.js';

describe('GET /api/health', () => {
  it('reports that the API is up', async () => {
    const { app } = buildTestApp();
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('returns a JSON 404 for unknown API routes', async () => {
    const { app } = buildTestApp();
    const res = await request(app).get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});
