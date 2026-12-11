import { describe, expect, it } from 'vitest';
import { FakeClock } from '../helpers/testApp.js';
import { openDatabase, withTransaction } from '../../src/db/database.js';
import { AuthService } from '../../src/modules/auth/auth.service.js';
import { BcryptPasswordHasher } from '../../src/modules/auth/password.js';
import { JwtTokenService } from '../../src/modules/auth/tokens.js';
import { BookingRepository } from '../../src/modules/bookings/booking.repository.js';
import { BookingService } from '../../src/modules/bookings/booking.service.js';
import { EventRepository } from '../../src/modules/events/event.repository.js';
import { EventService } from '../../src/modules/events/event.service.js';
import { UserRepository } from '../../src/modules/users/user.repository.js';

/**
 * These tests simulate a concurrent writer slipping in between a service's
 * check and its write, to prove the database-level guards still hold.
 */
describe('concurrency guards', () => {
  const clock = new FakeClock();
  const event = {
    code: 'RACE',
    name: 'Race',
    venue: 'V',
    category: 'concert' as const,
    startsAt: '2030-02-01T00:00:00.000Z',
    price: 10,
    seatsAvailable: 5,
  };

  it('maps a UNIQUE violation on email to EMAIL_TAKEN', async () => {
    const db = openDatabase(':memory:');
    const users = new UserRepository(db);
    users.findByEmail = () => undefined; // the pre-check "misses" the concurrent insert
    const auth = new AuthService(users, new BcryptPasswordHasher(4), new JwtTokenService('s'), clock);

    await auth.register({ name: 'A', email: 'a@x.io', password: 'password1' });
    await expect(auth.register({ name: 'B', email: 'a@x.io', password: 'password1' })).rejects.toMatchObject({
      code: 'EMAIL_TAKEN',
    });
  });

  it('maps a UNIQUE violation on event code to DUPLICATE_EVENT_CODE', () => {
    const db = openDatabase(':memory:');
    const repo = new EventRepository(db);
    repo.findByCode = () => undefined;
    const service = new EventService(repo, clock);

    service.create(event);
    expect(() => service.create(event)).toThrow(expect.objectContaining({ code: 'DUPLICATE_EVENT_CODE' }));
  });

  it('never oversells when seats disappear between the check and the update', () => {
    const db = openDatabase(':memory:');
    const events = new EventRepository(db);
    const created = new EventService(events, clock).create(event);
    const bookings = new BookingService(new BookingRepository(db), events, (w) => withTransaction(db, w), clock);
    db.prepare(`INSERT INTO users (name, email, password_hash, role, created_at) VALUES ('U', 'u@x.io', 'h', 'user', 'now')`).run();

    // A stale read: the service believes 5 seats remain, but only 1 does.
    const stale = { ...created, seatsAvailable: 5 };
    events.findById = () => stale;
    db.prepare('UPDATE events SET seats_available = 1 WHERE id = ?').run(created.id);

    expect(() => bookings.book(1, created.id, 3)).toThrow(expect.objectContaining({ code: 'INSUFFICIENT_SEATS' }));
    const row = db.prepare('SELECT seats_available AS s FROM events').get() as { s: number };
    expect(row.s).toBe(1);
    expect(db.prepare('SELECT COUNT(*) AS c FROM bookings').get()).toMatchObject({ c: 0 });
  });

  it('never cancels twice when a concurrent cancel wins the race', () => {
    const db = openDatabase(':memory:');
    const events = new EventRepository(db);
    const created = new EventService(events, clock).create(event);
    const bookingRepo = new BookingRepository(db);
    const bookings = new BookingService(bookingRepo, events, (w) => withTransaction(db, w), clock);
    db.prepare(`INSERT INTO users (name, email, password_hash, role, created_at) VALUES ('U', 'u@x.io', 'h', 'user', 'now')`).run();
    const booking = bookings.book(1, created.id, 2);

    // The service reads the booking as confirmed, but another request has just cancelled it.
    const staleRead = bookingRepo.findById(booking.id)!;
    bookingRepo.markCancelled(booking.id, clock.now().toISOString());
    bookingRepo.findById = () => staleRead;

    expect(() => bookings.cancel(1, booking.id)).toThrow(
      expect.objectContaining({ code: 'BOOKING_ALREADY_CANCELLED' }),
    );
  });
});
