import type { Clock } from '../../clock.js';
import { ConflictError, NotFoundError } from '../../errors.js';
import type { EventRepository } from '../events/event.repository.js';
import { hasStarted, type Event } from '../events/event.types.js';
import type { BookingRepository } from './booking.repository.js';
import type { Booking, BookingDetails, BookingEventSummary } from './booking.types.js';

/** Runs `work` atomically (all-or-nothing). */
export type TransactionRunner = <T>(work: () => T) => T;

/** Booking and cancellation rules. */
export class BookingService {
  constructor(
    private readonly bookings: BookingRepository,
    private readonly events: EventRepository,
    private readonly inTransaction: TransactionRunner,
    private readonly clock: Clock,
  ) {}

  /**
   * Books `tickets` seats for `userId`. `tickets` has already been validated as
   * a whole number >= 1; this enforces the rules that depend on stored state.
   */
  book(userId: number, eventId: number, tickets: number): BookingDetails {
    return this.inTransaction(() => {
      const now = this.clock.now();
      const event = this.events.findById(eventId);
      if (!event) {
        throw new NotFoundError('Event not found');
      }
      if (hasStarted(event, now)) {
        throw new ConflictError('EVENT_STARTED', 'This event has already started and can no longer be booked');
      }
      if (tickets > event.seatsAvailable || !this.events.takeSeats(event.id, tickets)) {
        throw insufficientSeats(event.seatsAvailable);
      }

      const booking = this.bookings.create({
        userId,
        eventId: event.id,
        tickets,
        unitPriceCents: event.priceCents,
        totalPriceCents: event.priceCents * tickets,
        status: 'confirmed',
        bookedAt: now.toISOString(),
        cancelledAt: null,
      });
      return this.withDetails(booking, summarise(event), now);
    });
  }

  private withDetails(booking: Booking, event: BookingEventSummary, now: Date): BookingDetails {
    return { ...booking, event, cancellable: booking.status === 'confirmed' && !hasStarted(event, now) };
  }
}

function summarise(event: Event): BookingEventSummary {
  const { id, code, name, venue, category, startsAt } = event;
  return { id, code, name, venue, category, startsAt };
}

function insufficientSeats(seatsAvailable: number): ConflictError {
  const message =
    seatsAvailable === 0
      ? 'This event is sold out'
      : `Only ${seatsAvailable} ${seatsAvailable === 1 ? 'seat is' : 'seats are'} available`;
  return new ConflictError('INSUFFICIENT_SEATS', message);
}
