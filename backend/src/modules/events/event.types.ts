export const EVENT_CATEGORIES = ['concert', 'conference', 'sports', 'theatre', 'comedy', 'other'] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

/** An event as stored. Money is kept in integer cents to avoid floating-point drift. */
export interface Event {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  priceCents: number;
  seatsAvailable: number;
  createdAt: string;
  updatedAt: string;
}

/** An event as sent to clients: price in major units (e.g. 49.99). */
export interface EventDto extends Omit<Event, 'priceCents'> {
  price: number;
}

export function toEventDto({ priceCents, ...event }: Event): EventDto {
  return { ...event, price: centsToAmount(priceCents) };
}

/** An event has started (and can no longer be booked or cancelled) once its start time is reached. */
export function hasStarted(event: Pick<Event, 'startsAt'>, now: Date): boolean {
  return new Date(event.startsAt).getTime() <= now.getTime();
}

export function amountToCents(amount: number): number {
  return Math.round(amount * 100);
}

export function centsToAmount(cents: number): number {
  return cents / 100;
}
