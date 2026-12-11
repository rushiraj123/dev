import { systemClock, type Clock } from './clock.js';
import { withTransaction, type Database } from './db/database.js';
import { AuthService } from './modules/auth/auth.service.js';
import { BcryptPasswordHasher } from './modules/auth/password.js';
import { JwtTokenService } from './modules/auth/tokens.js';
import { BookingRepository } from './modules/bookings/booking.repository.js';
import { BookingService } from './modules/bookings/booking.service.js';
import { EventRepository } from './modules/events/event.repository.js';
import { EventService } from './modules/events/event.service.js';
import { UserRepository } from './modules/users/user.repository.js';

export interface ServiceDependencies {
  db: Database;
  jwtSecret: string;
  jwtExpiresIn?: string;
  clock?: Clock;
  /** bcrypt cost factor; tests use a low value to stay fast. */
  bcryptRounds?: number;
}

export interface Services {
  auth: AuthService;
  events: EventService;
  bookings: BookingService;
}

/**
 * Composition root for the domain: builds repositories and services and wires
 * their dependencies. Used by the HTTP app, the seed script and tests.
 */
export function createServices(deps: ServiceDependencies): Services {
  const clock = deps.clock ?? systemClock;
  const users = new UserRepository(deps.db);
  const events = new EventRepository(deps.db);
  const bookings = new BookingRepository(deps.db);

  return {
    auth: new AuthService(
      users,
      new BcryptPasswordHasher(deps.bcryptRounds),
      new JwtTokenService(deps.jwtSecret, deps.jwtExpiresIn),
      clock,
    ),
    events: new EventService(events, clock),
    bookings: new BookingService(bookings, events, (work) => withTransaction(deps.db, work), clock),
  };
}
