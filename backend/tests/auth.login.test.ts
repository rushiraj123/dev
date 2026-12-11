import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { buildTestApp, type TestContext } from './helpers/testApp.js';

describe('POST /api/auth/login', () => {
  let ctx: TestContext;
  const credentials = { email: 'ravi@example.com', password: 'correct-horse' };

  beforeEach(async () => {
    ctx = buildTestApp();
    await request(ctx.app)
      .post('/api/auth/register')
      .send({ name: 'Ravi', ...credentials })
      .expect(201);
  });

  it('returns a token and the user for valid credentials', async () => {
    const res = await request(ctx.app).post('/api/auth/login').send(credentials);

    expect(res.status).toBe(200);
    expect(typeof res.body.token).toBe('string');
    expect(res.body.user).toMatchObject({ name: 'Ravi', email: 'ravi@example.com', role: 'user' });
    expect(res.body.user).not.toHaveProperty('passwordHash');
  });

  it('treats the email case-insensitively', async () => {
    const res = await request(ctx.app)
      .post('/api/auth/login')
      .send({ ...credentials, email: 'RAVI@example.com' });

    expect(res.status).toBe(200);
  });

  it('rejects a wrong password with 401', async () => {
    const res = await request(ctx.app)
      .post('/api/auth/login')
      .send({ ...credentials, password: 'wrong-password' });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('gives an unknown email the same response as a wrong password (no account enumeration)', async () => {
    const wrongPassword = await request(ctx.app)
      .post('/api/auth/login')
      .send({ ...credentials, password: 'wrong-password' });
    const unknownEmail = await request(ctx.app)
      .post('/api/auth/login')
      .send({ ...credentials, email: 'nobody@example.com' });

    expect(unknownEmail.status).toBe(401);
    expect(unknownEmail.body).toEqual(wrongPassword.body);
  });

  it('rejects a request without credentials with 400', async () => {
    const res = await request(ctx.app).post('/api/auth/login').send({});

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects a malformed JSON body with 400', async () => {
    const res = await request(ctx.app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": ');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('MALFORMED_JSON');
  });
});
