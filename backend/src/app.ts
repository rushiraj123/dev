import cors from 'cors';
import express, { type Express } from 'express';
import { systemClock, type Clock } from './clock.js';
import type { Database } from './db/database.js';
import { errorHandler, notFoundHandler } from './http/errorHandler.js';

export interface AppDependencies {
  db: Database;
  jwtSecret: string;
  jwtExpiresIn?: string;
  clock?: Clock;
  /** bcrypt cost factor; tests use a low value to stay fast. */
  bcryptRounds?: number;
  corsOrigin?: string;
}

/**
 * Composition root: wires repositories, services and routers together and
 * returns a ready-to-listen Express app. Nothing here touches globals, so tests
 * can build as many isolated apps as they like.
 */
export function createApp(deps: AppDependencies): Express {
  const app = express();

  app.use(cors({ origin: deps.corsOrigin ?? '*' }));
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', time: (deps.clock ?? systemClock).now().toISOString() });
  });

  app.use('/api', notFoundHandler);
  app.use(errorHandler);
  return app;
}
