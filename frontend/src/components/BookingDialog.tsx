import { useState, type FormEvent } from 'react';
import { ApiError } from '../api/client';
import { eventsApi } from '../api/endpoints';
import type { Booking, EventItem } from '../api/types';
import { formatDateTime, formatPrice } from '../lib/format';
import { AlertIcon, MinusIcon, PlusIcon } from './icons';
import { Modal } from './Modal';

interface BookingDialogProps {
  event: EventItem;
  onClose: () => void;
  onBooked: (booking: Booking) => void;
}

/** Validates the ticket count the same way the API does; returns an error message or null. */
function validateTickets(text: string, seatsAvailable: number): string | null {
  if (!/^\d+$/.test(text) || Number(text) < 1) return 'Choose a whole number of tickets, at least 1.';
  if (Number(text) > seatsAvailable) {
    return `Only ${seatsAvailable} ${seatsAvailable === 1 ? 'seat is' : 'seats are'} available.`;
  }
  return null;
}

export function BookingDialog({ event, onClose, onBooked }: BookingDialogProps) {
  const [ticketsText, setTicketsText] = useState('1');
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const validationError = validateTickets(ticketsText, event.seatsAvailable);
  const tickets = validationError ? 0 : Number(ticketsText);
  const total = Math.round(event.price * 100 * Math.max(tickets, 0)) / 100;

  const step = (delta: number) => {
    const current = Number.parseInt(ticketsText, 10) || 0;
    setTicketsText(String(Math.min(Math.max(current + delta, 1), event.seatsAvailable)));
    setApiError(null);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (validationError) return;
    setSubmitting(true);
    setApiError(null);
    try {
      onBooked(await eventsApi.book(event.id, tickets));
    } catch (error) {
      setApiError(error instanceof ApiError ? error.message : 'Booking failed. Please try again.');
      setSubmitting(false);
    }
  };

  const current = Number.parseInt(ticketsText, 10) || 0;

  return (
    <Modal
      title="Book tickets"
      onClose={onClose}
      size="sm"
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="booking-form" className="btn-primary" disabled={!!validationError || submitting}>
            {submitting ? 'Booking…' : 'Confirm booking'}
          </button>
        </>
      }
    >
      <form id="booking-form" onSubmit={submit} noValidate>
        <div className="rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-100">
          <p className="font-display font-semibold text-slate-900">{event.name}</p>
          <p className="mt-0.5 text-sm text-slate-600">{formatDateTime(event.startsAt)}</p>
          <p className="text-sm text-slate-600">{event.venue}</p>
          <p className="mt-2 text-sm text-slate-500">
            {formatPrice(event.price)} per ticket · {event.seatsAvailable} available
          </p>
        </div>

        <label htmlFor="ticket-count" className="field-label mt-5">
          Number of tickets
        </label>
        <div className="flex items-center gap-3">
          <button type="button" className="btn-secondary h-11 w-11 rounded-full p-0" onClick={() => step(-1)} disabled={current <= 1} aria-label="Decrease tickets">
            <MinusIcon className="h-4 w-4" />
          </button>
          <input
            id="ticket-count"
            className="field-input w-24 text-center font-display text-lg font-semibold"
            inputMode="numeric"
            value={ticketsText}
            onChange={(e) => {
              setTicketsText(e.target.value.trim());
              setApiError(null);
            }}
            aria-invalid={!!validationError}
            aria-describedby="ticket-help"
          />
          <button
            type="button"
            className="btn-secondary h-11 w-11 rounded-full p-0"
            onClick={() => step(1)}
            disabled={current >= event.seatsAvailable}
            aria-label="Increase tickets"
          >
            <PlusIcon className="h-4 w-4" />
          </button>
        </div>
        <p id="ticket-help" className={`mt-2 min-h-5 text-sm ${validationError ? 'text-rose-600' : 'text-slate-500'}`}>
          {validationError ?? `Up to ${event.seatsAvailable} tickets.`}
        </p>

        <div className="mt-4 flex items-baseline justify-between border-t border-dashed border-slate-200 pt-4">
          <span className="text-sm font-medium text-slate-600">Total</span>
          <span data-testid="booking-total" className="font-display text-2xl font-bold text-slate-900">
            {validationError ? '—' : formatPrice(total)}
          </span>
        </div>

        {apiError && (
          <div role="alert" className="mt-4 flex items-start gap-2 rounded-xl bg-rose-50 p-3 text-sm text-rose-700 ring-1 ring-rose-100">
            <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
            {apiError}
          </div>
        )}
      </form>
    </Modal>
  );
}
