import type { Clock } from '../../clock.js';
import { ConflictError, ForbiddenError, NotFoundError } from '../../errors.js';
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

  /** The user's bookings, most recent first. */
  listForUser(userId: number): BookingDetails[] {
    const now = this.clock.now();
    return this.bookings.listForUser(userId).map(({ event, ...booking }) => this.withDetails(booking, event, now));
  }

  /**
   * Cancels a booking: only its owner may, only before the event starts, and
   * only once. The booking's tickets go back to the event's seats.
   */
  cancel(userId: number, bookingId: number): BookingDetails {
    return this.inTransaction(() => {
      const now = this.clock.now();
      const booking = this.bookings.findById(bookingId);
      if (!booking) {
        throw new NotFoundError('Booking not found');
      }
      if (booking.userId !== userId) {
        throw new ForbiddenError('You can only cancel your own bookings');
      }
      if (booking.status === 'cancelled') {
        throw alreadyCancelled();
      }
      // Bookings are deleted together with their event, so the event exists.
      const event = this.events.findById(booking.eventId)!;
      if (hasStarted(event, now)) {
        throw new ConflictError('EVENT_STARTED', 'This event has already started, so the booking can no longer be cancelled');
      }
      const cancelledAt = now.toISOString();
      if (!this.bookings.markCancelled(booking.id, cancelledAt)) {
        throw alreadyCancelled();
      }
      this.events.addSeats(event.id, booking.tickets);

      return this.withDetails({ ...booking, status: 'cancelled', cancelledAt }, summarise(event), now);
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

function alreadyCancelled(): ConflictError {
  return new ConflictError('BOOKING_ALREADY_CANCELLED', 'This booking has already been cancelled');
}

function insufficientSeats(seatsAvailable: number): ConflictError {
  const message =
    seatsAvailable === 0
      ? 'This event is sold out'
      : `Only ${seatsAvailable} ${seatsAvailable === 1 ? 'seat is' : 'seats are'} available`;
  return new ConflictError('INSUFFICIENT_SEATS', message);
}
