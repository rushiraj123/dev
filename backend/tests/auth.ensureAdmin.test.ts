import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { eventPayload } from './helpers/fixtures.js';
import { buildTestApp, type TestContext } from './helpers/testApp.js';

describe('AuthService.ensureAdmin (used by the seed script)', () => {
  let ctx: TestContext;
  const admin = { name: 'Site Admin', email: 'Admin@Example.com', password: 'admin-pass-123' };

  beforeEach(() => {
    ctx = buildTestApp();
  });

  const login = (email: string, password: string) =>
    request(ctx.app).post('/api/auth/login').send({ email, password });

  it('creates an admin account that can log in and manage events', async () => {
    const user = await ctx.services.auth.ensureAdmin(admin);
    expect(user).toMatchObject({ email: 'admin@example.com', role: 'admin', name: 'Site Admin' });

    const res = await login('admin@example.com', admin.password).expect(200);
    expect(res.body.user.role).toBe('admin');
    await request(ctx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${res.body.token}`)
      .send(eventPayload())
      .expect(201);
  });

  it('promotes an existing account with that email and sets the configured password', async () => {
    await request(ctx.app)
      .post('/api/auth/register')
      .send({ name: 'Early Bird', email: 'admin@example.com', password: 'old-password' })
      .expect(201);

    await ctx.services.auth.ensureAdmin(admin);

    expect((await login('admin@example.com', 'old-password')).status).toBe(401);
    const res = await login('admin@example.com', admin.password).expect(200);
    expect(res.body.user.role).toBe('admin');
  });

  it('is idempotent', async () => {
    await ctx.services.auth.ensureAdmin(admin);
    await ctx.services.auth.ensureAdmin(admin);

    const { count } = ctx.db.prepare(`SELECT COUNT(*) AS count FROM users WHERE role = 'admin'`).get() as {
      count: number;
    };
    expect(count).toBe(1);
  });

  it('validates the configured credentials', async () => {
    await expect(ctx.services.auth.ensureAdmin({ ...admin, password: 'short' })).rejects.toThrow(/at least 8/);
  });
});
