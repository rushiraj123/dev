import cors from 'cors';
import express, { type Express } from 'express';
import { systemClock, type Clock } from './clock.js';
import { withTransaction, type Database } from './db/database.js';
import { authenticate } from './http/auth.middleware.js';
import { errorHandler, notFoundHandler } from './http/errorHandler.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { AuthService } from './modules/auth/auth.service.js';
import { BcryptPasswordHasher } from './modules/auth/password.js';
import { JwtTokenService } from './modules/auth/tokens.js';
import { BookingRepository } from './modules/bookings/booking.repository.js';
import { bookingRouter } from './modules/bookings/booking.routes.js';
import { BookingService } from './modules/bookings/booking.service.js';
import { EventRepository } from './modules/events/event.repository.js';
import { eventRouter } from './modules/events/event.routes.js';
import { EventService } from './modules/events/event.service.js';
import { UserRepository } from './modules/users/user.repository.js';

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
  const clock = deps.clock ?? systemClock;

  const users = new UserRepository(deps.db);
  const tokens = new JwtTokenService(deps.jwtSecret, deps.jwtExpiresIn);
  const authService = new AuthService(users, new BcryptPasswordHasher(deps.bcryptRounds), tokens, clock);
  const eventRepository = new EventRepository(deps.db);
  const eventService = new EventService(eventRepository, clock);
  const bookingService = new BookingService(
    new BookingRepository(deps.db),
    eventRepository,
    (work) => withTransaction(deps.db, work),
    clock,
  );
  const requireAuth = authenticate(authService);

  const app = express();

  app.use(cors({ origin: deps.corsOrigin ?? '*' }));
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', time: clock.now().toISOString() });
  });
  app.use('/api/auth', authRouter(authService));
  app.use('/api/events', requireAuth, eventRouter(eventService));
  app.use('/api', bookingRouter(bookingService, requireAuth));

  app.use('/api', notFoundHandler);
  app.use(errorHandler);
  return app;
}
