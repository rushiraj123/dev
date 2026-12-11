import { centsToAmount, type Event } from '../events/event.types.js';

export type BookingStatus = 'confirmed' | 'cancelled';

export interface Booking {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  /** Ticket price at the moment of booking — later price changes do not affect it. */
  unitPriceCents: number;
  totalPriceCents: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
}

/** The parts of an event a booking needs to display. */
export type BookingEventSummary = Pick<Event, 'id' | 'code' | 'name' | 'venue' | 'category' | 'startsAt'>;

export interface BookingDetails extends Booking {
  event: BookingEventSummary;
  /** True while the booking is confirmed and its event has not started. */
  cancellable: boolean;
}

export interface BookingDto extends Omit<BookingDetails, 'unitPriceCents' | 'totalPriceCents'> {
  unitPrice: number;
  totalPrice: number;
}

export function toBookingDto({ unitPriceCents, totalPriceCents, ...booking }: BookingDetails): BookingDto {
  return { ...booking, unitPrice: centsToAmount(unitPriceCents), totalPrice: centsToAmount(totalPriceCents) };
}
