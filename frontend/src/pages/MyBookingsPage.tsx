import { useState } from 'react';
import { Link } from 'react-router';
import { ApiError } from '../api/client';
import { bookingsApi } from '../api/endpoints';
import type { Booking } from '../api/types';
import { CategoryBadge } from '../components/CategoryBadge';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { ErrorAlert } from '../components/ErrorAlert';
import { ClockIcon, MapPinIcon, TicketIcon } from '../components/icons';
import { useToast } from '../components/Toast';
import { useAsync } from '../hooks/useAsync';
import { dateBadge, formatDateTime, formatPrice } from '../lib/format';

function statusOf(booking: Booking): { label: string; className: string } {
  if (booking.status === 'cancelled') return { label: 'Cancelled', className: 'bg-slate-100 text-slate-600' };
  if (!booking.cancellable) return { label: 'Event started', className: 'bg-indigo-50 text-indigo-700' };
  return { label: 'Confirmed', className: 'bg-emerald-50 text-emerald-700' };
}

export function MyBookingsPage() {
  const { notify } = useToast();
  const { data: bookings, error, loading, reload, setData } = useAsync(() => bookingsApi.mine(), []);
  const [toCancel, setToCancel] = useState<Booking | null>(null);

  const cancel = async (booking: Booking) => {
    try {
      const updated = await bookingsApi.cancel(booking.id);
      setData((all = []) => all.map((b) => (b.id === updated.id ? updated : b)));
      notify({
        tone: 'success',
        title: 'Booking cancelled',
        description: `${booking.tickets} ${booking.tickets === 1 ? 'ticket was' : 'tickets were'} released for ${booking.event.name}.`,
      });
    } catch (err) {
      notify({ tone: 'error', title: 'Could not cancel booking', description: err instanceof ApiError ? err.message : undefined });
    } finally {
      setToCancel(null);
    }
  };

  const active = bookings?.filter((b) => b.status === 'confirmed' && b.cancellable) ?? [];
  const ticketsHeld = active.reduce((sum, b) => sum + b.tickets, 0);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <header className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-semibold text-slate-900">My bookings</h1>
          <p className="mt-1 text-slate-600">Your tickets, past and upcoming.</p>
        </div>
        {bookings && bookings.length > 0 && (
          <dl className="flex gap-3">
            <div className="card px-4 py-2.5">
              <dt className="text-xs text-slate-500">Upcoming</dt>
              <dd className="font-display text-xl font-semibold">{active.length}</dd>
            </div>
            <div className="card px-4 py-2.5">
              <dt className="text-xs text-slate-500">Tickets held</dt>
              <dd className="font-display text-xl font-semibold">{ticketsHeld}</dd>
            </div>
          </dl>
        )}
      </header>

      <div className="mt-8">
        {error ? (
          <div className="space-y-3">
            <ErrorAlert message={error} />
            <button type="button" className="btn-secondary" onClick={reload}>
              Try again
            </button>
          </div>
        ) : loading && !bookings ? (
          <div className="space-y-4" aria-label="Loading bookings">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-32 animate-pulse rounded-2xl bg-slate-200/70" />
            ))}
          </div>
        ) : bookings && bookings.length === 0 ? (
          <EmptyState emoji="🎟️" title="No bookings yet">
            <p>When you book tickets they'll show up here.</p>
            <Link to="/" className="btn-primary mt-5">
              Browse events
            </Link>
          </EmptyState>
        ) : (
          <ul className="space-y-4">
            {bookings?.map((booking) => {
              const status = statusOf(booking);
              const badge = dateBadge(booking.event.startsAt);
              const dimmed = booking.status === 'cancelled';
              return (
                <li key={booking.id} className={`card flex animate-slide-up flex-col overflow-hidden sm:flex-row ${dimmed ? 'opacity-70' : ''}`}>
                  <div className="flex items-center gap-4 border-b-2 border-dashed border-slate-200 bg-slate-50/70 px-5 py-4 sm:w-32 sm:flex-col sm:justify-center sm:border-r-2 sm:border-b-0">
                    <div className="text-center">
                      <p className="text-xs font-bold tracking-widest text-rose-500">{badge.month}</p>
                      <p className="font-display text-3xl leading-none font-bold text-slate-900">{badge.day}</p>
                      <p className="text-xs text-slate-500">{badge.weekday}</p>
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <CategoryBadge category={booking.event.category} />
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${status.className}`}>{status.label}</span>
                      </div>
                      <h2 className={`mt-2 font-display text-lg font-semibold text-slate-900 ${dimmed ? 'line-through decoration-slate-400' : ''}`}>
                        {booking.event.name}
                      </h2>
                      <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600">
                        <MapPinIcon className="h-4 w-4 text-slate-400" /> {booking.event.venue}
                      </p>
                      <p className="flex items-center gap-1.5 text-sm text-slate-600">
                        <ClockIcon className="h-4 w-4 text-slate-400" /> {formatDateTime(booking.event.startsAt)}
                      </p>
                      <p className="mt-2 text-xs text-slate-400">
                        Booked {formatDateTime(booking.bookedAt)} · Ref #{String(booking.id).padStart(5, '0')}
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                      <div className="sm:text-right">
                        <p className="flex items-center gap-1.5 text-sm text-slate-600 sm:justify-end">
                          <TicketIcon className="h-4 w-4 text-slate-400" />
                          {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
                        </p>
                        <p className="font-display text-xl font-bold text-slate-900">{formatPrice(booking.totalPrice)}</p>
                      </div>
                      {booking.status === 'confirmed' && booking.cancellable && (
                        <button type="button" className="btn-secondary text-rose-600 hover:border-rose-200 hover:bg-rose-50" onClick={() => setToCancel(booking)}>
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {toCancel && (
        <ConfirmDialog
          title="Cancel this booking?"
          confirmLabel="Yes, cancel booking"
          cancelLabel="Keep booking"
          onConfirm={() => cancel(toCancel)}
          onClose={() => setToCancel(null)}
        >
          Your {toCancel.tickets} {toCancel.tickets === 1 ? 'ticket' : 'tickets'} for <strong>{toCancel.event.name}</strong> will be released for others to
          book. This can't be undone.
        </ConfirmDialog>
      )}
    </div>
  );
}
