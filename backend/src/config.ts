/**
 * Application configuration, read once from environment variables.
 * Keeping all env access here means the rest of the code receives plain,
 * typed values and stays easy to test.
 */
export interface AppConfig {
  port: number;
  databasePath: string;
  jwtSecret: string;
  jwtExpiresIn: string;
  corsOrigin: string;
}

const DEV_ONLY_SECRET = 'dev-only-insecure-secret';

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const jwtSecret = env.JWT_SECRET ?? DEV_ONLY_SECRET;
  if (env.NODE_ENV === 'production' && jwtSecret === DEV_ONLY_SECRET) {
    throw new Error('JWT_SECRET must be set in production');
  }

  return {
    port: Number(env.PORT ?? 4000),
    databasePath: env.DATABASE_PATH ?? './data/event-booking.db',
    jwtSecret,
    jwtExpiresIn: env.JWT_EXPIRES_IN ?? '12h',
    corsOrigin: env.CORS_ORIGIN ?? 'http://localhost:5173',
  };
}
