import { apiRequest } from './client';
import type { AuthResponse, Booking, EventFilters, EventInput, EventItem } from './types';

export const authApi = {
  login: (email: string, password: string) =>
    apiRequest<AuthResponse>('/api/auth/login', { method: 'POST', body: { email, password } }),
  register: (name: string, email: string, password: string) =>
    apiRequest<AuthResponse>('/api/auth/register', { method: 'POST', body: { name, email, password } }),
};

export const eventsApi = {
  listUpcoming: () => apiRequest<EventItem[]>('/api/events'),
  search: (filters: EventFilters) => apiRequest<EventItem[]>('/api/events/search', { query: { ...filters } }),
  create: (input: EventInput) => apiRequest<EventItem>('/api/events', { method: 'POST', body: input }),
  update: (id: number, patch: Partial<EventInput>) =>
    apiRequest<EventItem>(`/api/events/${id}`, { method: 'PUT', body: patch }),
  remove: (id: number) => apiRequest<void>(`/api/events/${id}`, { method: 'DELETE' }),
  addSeats: (id: number, seats: number) =>
    apiRequest<EventItem>(`/api/events/${id}/add-seats`, { method: 'POST', body: { seats } }),
  book: (id: number, tickets: number) =>
    apiRequest<Booking>(`/api/events/${id}/book`, { method: 'POST', body: { tickets } }),
};

export const bookingsApi = {
  mine: () => apiRequest<Booking[]>('/api/bookings/me'),
  cancel: (id: number) => apiRequest<Booking>(`/api/bookings/${id}/cancel`, { method: 'POST' }),
};
