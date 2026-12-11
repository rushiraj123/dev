import { useState } from 'react';
import { eventsApi } from '../api/endpoints';
import type { Booking, EventItem } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { BookingDialog } from '../components/BookingDialog';
import { EmptyState } from '../components/EmptyState';
import { ErrorAlert } from '../components/ErrorAlert';
import { EventCard } from '../components/EventCard';
import { EMPTY_FILTERS, EventFilters, hasActiveFilters, type FilterValues } from '../components/EventFilters';
import { useToast } from '../components/Toast';
import { useAsync } from '../hooks/useAsync';
import { endOfLocalDay, startOfLocalDay } from '../lib/datetime';

/** Converts form values to API query parameters (local days → ISO bounds). */
function toSearchQuery(f: FilterValues) {
  return {
    name: f.name.trim(),
    venue: f.venue.trim(),
    category: f.category,
    from: f.fromDate ? startOfLocalDay(f.fromDate) : '',
    to: f.toDate ? endOfLocalDay(f.toDate) : '',
    minPrice: f.minPrice,
    maxPrice: f.maxPrice,
  };
}

export function EventsPage() {
  const { user } = useAuth();
  const { notify } = useToast();
  const [filters, setFilters] = useState<FilterValues>(EMPTY_FILTERS);
  const [bookingEvent, setBookingEvent] = useState<EventItem | null>(null);
  const filtering = hasActiveFilters(filters);

  const { data: events, error, loading, reload } = useAsync(
    () => (filtering ? eventsApi.search(toSearchQuery(filters)) : eventsApi.listUpcoming()),
    [filters],
  );

  const onBooked = (booking: Booking) => {
    setBookingEvent(null);
    notify({
      tone: 'success',
      title: `Booked ${booking.tickets} ${booking.tickets === 1 ? 'ticket' : 'tickets'} for ${booking.event.name}`,
      description: 'Find it any time under My bookings.',
    });
    reload();
  };

  return (
    <>
      <section className="relative overflow-hidden bg-ink-900">
        <div className="absolute -top-40 left-1/4 h-96 w-96 rounded-full bg-indigo-600/40 blur-3xl" />
        <div className="absolute -right-20 -bottom-40 h-96 w-96 rounded-full bg-fuchsia-600/30 blur-3xl" />
        <div className="relative mx-auto max-w-6xl px-4 pt-12 pb-10 sm:px-6 sm:pt-16">
          <p className="text-sm font-medium text-indigo-200">Hi {user?.name.split(' ')[0]} 👋</p>
          <h1 className="mt-2 max-w-2xl font-display text-4xl leading-tight font-semibold text-white sm:text-5xl">
            Discover events worth{' '}
            <span className="bg-gradient-to-r from-indigo-300 via-fuchsia-300 to-amber-200 bg-clip-text text-transparent">showing up for</span>
          </h1>
          <div className="mt-8">
            <EventFilters value={filters} onApply={setFilters} />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="mb-6 flex items-center justify-between gap-4">
          <h2 className="font-display text-xl font-semibold text-slate-900">
            {filtering ? 'Search results' : 'Upcoming events'}
            {events && !loading && (
              <span className="ml-2 text-base font-normal text-slate-500">
                · {events.length} {events.length === 1 ? 'event' : 'events'}
              </span>
            )}
          </h2>
          {filtering && (
            <button type="button" className="btn-ghost" onClick={() => setFilters(EMPTY_FILTERS)}>
              Clear filters
            </button>
          )}
        </div>

        {error ? (
          <div className="space-y-3">
            <ErrorAlert message={error} />
            <button type="button" className="btn-secondary" onClick={reload}>
              Try again
            </button>
          </div>
        ) : loading && !events ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-label="Loading events">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="h-80 animate-pulse rounded-3xl bg-slate-200/70" />
            ))}
          </div>
        ) : events && events.length === 0 ? (
          <EmptyState emoji="🔍" title="No events found">
            {filtering ? 'Try widening your search or clearing some filters.' : 'New events are added all the time. Check back soon!'}
          </EmptyState>
        ) : (
          <div className={`grid gap-6 transition-opacity sm:grid-cols-2 lg:grid-cols-3 ${loading ? 'opacity-60' : ''}`}>
            {events?.map((event) => <EventCard key={event.id} event={event} onBook={setBookingEvent} />)}
          </div>
        )}
      </section>

      {bookingEvent && <BookingDialog event={bookingEvent} onClose={() => setBookingEvent(null)} onBooked={onBooked} />}
    </>
  );
}
