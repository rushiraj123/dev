import type { EventItem } from '../api/types';

export type BookabilityReason = 'available' | 'sold-out' | 'started';

export interface Bookability {
  canBook: boolean;
  reason: BookabilityReason;
  /** Text for the Book button. */
  label: string;
}

/** Number of seats at or below which we nudge users with "only N left". */
export const LOW_SEATS_THRESHOLD = 10;

/**
 * Whether the Book button should be enabled. Mirrors the API's rules: an
 * event that has started (start time reached) or has no seats can't be booked.
 */
export function getBookability(event: Pick<EventItem, 'startsAt' | 'seatsAvailable'>, now: Date): Bookability {
  if (new Date(event.startsAt).getTime() <= now.getTime()) {
    return { canBook: false, reason: 'started', label: 'Event started' };
  }
  if (event.seatsAvailable <= 0) {
    return { canBook: false, reason: 'sold-out', label: 'Sold out' };
  }
  return { canBook: true, reason: 'available', label: 'Book' };
}

export type SeatsLevel = 'none' | 'low' | 'plenty';

export function seatsLabel(seats: number): { text: string; level: SeatsLevel } {
  if (seats <= 0) return { text: 'Sold out', level: 'none' };
  if (seats <= LOW_SEATS_THRESHOLD) {
    return { text: `Only ${seats} ${seats === 1 ? 'seat' : 'seats'} left`, level: 'low' };
  }
  return { text: `${seats.toLocaleString('en-IN')} seats left`, level: 'plenty' };
}
