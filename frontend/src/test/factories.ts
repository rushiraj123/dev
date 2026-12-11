import type { Booking, EventItem } from '../api/types';

let id = 0;

export function makeEvent(overrides: Partial<EventItem> = {}): EventItem {
  id += 1;
  return {
    id,
    code: `EVT-${id}`,
    name: 'Monsoon Indie Nights',
    venue: 'Phoenix Arena, Mumbai',
    category: 'concert',
    startsAt: '2030-01-05T14:00:00.000Z',
    price: 1499,
    seatsAvailable: 120,
    createdAt: '2029-12-01T00:00:00.000Z',
    updatedAt: '2029-12-01T00:00:00.000Z',
    ...overrides,
  };
}

export function makeBooking(overrides: Partial<Booking> = {}): Booking {
  id += 1;
  return {
    id,
    userId: 1,
    eventId: 99,
    tickets: 2,
    unitPrice: 750,
    totalPrice: 1500,
    status: 'confirmed',
    bookedAt: '2029-12-20T10:00:00.000Z',
    cancelledAt: null,
    cancellable: true,
    event: {
      id: 99,
      code: 'DREAM-PLAY',
      name: "A Midsummer Night's Dream",
      venue: 'Prithvi Theatre, Mumbai',
      category: 'theatre',
      startsAt: '2030-01-10T14:30:00.000Z',
    },
    ...overrides,
  };
}
