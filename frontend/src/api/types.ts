/** Shapes returned by the backend API. */

export type Role = 'user' | 'admin';

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export const EVENT_CATEGORIES = ['concert', 'conference', 'sports', 'theatre', 'comedy', 'other'] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export interface EventItem {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  price: number;
  seatsAvailable: number;
  createdAt: string;
  updatedAt: string;
}

export type EventInput = Pick<EventItem, 'code' | 'name' | 'venue' | 'category' | 'startsAt' | 'price' | 'seatsAvailable'>;

export interface EventFilters {
  name?: string;
  venue?: string;
  category?: EventCategory | '';
  /** ISO timestamps */
  from?: string;
  to?: string;
  minPrice?: string;
  maxPrice?: string;
}

export type BookingStatus = 'confirmed' | 'cancelled';

export interface Booking {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  unitPrice: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
  cancellable: boolean;
  event: Pick<EventItem, 'id' | 'code' | 'name' | 'venue' | 'category' | 'startsAt'>;
}

export interface ApiErrorBody {
  error: { code: string; message: string; details?: Array<{ field: string; message: string }> };
}
