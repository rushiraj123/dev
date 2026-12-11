import cors from 'cors';
import express, { type Express } from 'express';
import { systemClock } from './clock.js';
import { createServices, type ServiceDependencies, type Services } from './container.js';
import { authenticate } from './http/auth.middleware.js';
import { errorHandler, notFoundHandler } from './http/errorHandler.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { bookingRouter } from './modules/bookings/booking.routes.js';
import { eventRouter } from './modules/events/event.routes.js';

export interface AppDependencies extends ServiceDependencies {
  corsOrigin?: string;
  /** Pre-built services (e.g. shared with a test); built from `deps` when omitted. */
  services?: Services;
}

/**
 * Builds the HTTP layer on top of the services and returns a ready-to-listen
 * Express app. Nothing here touches globals, so tests can build as many
 * isolated apps as they like.
 */
export function createApp(deps: AppDependencies): Express {
  const clock = deps.clock ?? systemClock;
  const services = deps.services ?? createServices(deps);
  const requireAuth = authenticate(services.auth);

  const app = express();
  app.use(cors({ origin: deps.corsOrigin ?? '*' }));
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', time: clock.now().toISOString() });
  });
  app.use('/api/auth', authRouter(services.auth));
  app.use('/api/events', requireAuth, eventRouter(services.events));
  app.use('/api', bookingRouter(services.bookings, requireAuth));

  app.use('/api', notFoundHandler);
  app.use(errorHandler);
  return app;
}
