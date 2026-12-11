import { describe, expect, it } from 'vitest';
import { loadConfig } from '../../src/config.js';

describe('loadConfig', () => {
  it('provides sensible local-development defaults', () => {
    expect(loadConfig({})).toEqual({
      port: 4000,
      databasePath: './data/event-booking.db',
      jwtSecret: 'dev-only-insecure-secret',
      jwtExpiresIn: '12h',
      corsOrigin: 'http://localhost:5173',
    });
  });

  it('reads values from the environment', () => {
    const config = loadConfig({
      PORT: '8080',
      DATABASE_PATH: '/tmp/x.db',
      JWT_SECRET: 's3cret',
      JWT_EXPIRES_IN: '1h',
      CORS_ORIGIN: 'https://tickets.example.com',
    });
    expect(config).toMatchObject({ port: 8080, databasePath: '/tmp/x.db', jwtSecret: 's3cret', jwtExpiresIn: '1h' });
  });

  it('refuses to run in production with the development JWT secret', () => {
    expect(() => loadConfig({ NODE_ENV: 'production' })).toThrow(/JWT_SECRET/);
  });
});
