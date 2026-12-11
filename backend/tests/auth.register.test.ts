import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { buildTestApp, type TestContext } from './helpers/testApp.js';

describe('POST /api/auth/register', () => {
  let ctx: TestContext;
  beforeEach(() => {
    ctx = buildTestApp();
  });

  const validUser = { name: 'Asha Rao', email: 'asha@example.com', password: 'sup3r-secret' };

  it('creates a user and returns a JWT with the public user profile', async () => {
    const res = await request(ctx.app).post('/api/auth/register').send(validUser);

    expect(res.status).toBe(201);
    expect(typeof res.body.token).toBe('string');
    expect(res.body.user).toMatchObject({ name: 'Asha Rao', email: 'asha@example.com', role: 'user' });
    expect(res.body.user.id).toEqual(expect.any(Number));
    expect(res.body.user).not.toHaveProperty('password');
    expect(res.body.user).not.toHaveProperty('passwordHash');
  });

  it('stores a hash of the password, never the password itself', async () => {
    await request(ctx.app).post('/api/auth/register').send(validUser);

    const row = ctx.db.prepare('SELECT password_hash FROM users WHERE email = ?').get(validUser.email) as {
      password_hash: string;
    };
    expect(row.password_hash).toBeDefined();
    expect(row.password_hash).not.toBe(validUser.password);
  });

  it('normalises the email (trimmed, lower-case)', async () => {
    const res = await request(ctx.app)
      .post('/api/auth/register')
      .send({ ...validUser, email: '  Asha@Example.COM ' });

    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe('asha@example.com');
  });

  it('rejects an email that is already registered', async () => {
    await request(ctx.app).post('/api/auth/register').send(validUser);
    const res = await request(ctx.app)
      .post('/api/auth/register')
      .send({ ...validUser, email: 'ASHA@example.com' });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_TAKEN');
  });

  it('never lets a client register itself as an admin', async () => {
    const res = await request(ctx.app)
      .post('/api/auth/register')
      .send({ ...validUser, role: 'admin' });

    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('user');
  });

  it.each([
    ['missing name', { email: 'a@example.com', password: 'sup3r-secret' }, 'name'],
    ['blank name', { name: '   ', email: 'a@example.com', password: 'sup3r-secret' }, 'name'],
    ['invalid email', { name: 'A', email: 'not-an-email', password: 'sup3r-secret' }, 'email'],
    ['short password', { name: 'A', email: 'a@example.com', password: 'short' }, 'password'],
  ])('rejects %s with a 400 that names the offending field', async (_label, body, field) => {
    const res = await request(ctx.app).post('/api/auth/register').send(body);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details).toEqual(expect.arrayContaining([expect.objectContaining({ field })]));
  });
});
