import { useState } from 'react';
import { ApiError } from '../../api/client';
import { eventsApi } from '../../api/endpoints';
import type { EventInput, EventItem } from '../../api/types';
import { AddSeatsDialog } from '../../components/AddSeatsDialog';
import { CategoryBadge } from '../../components/CategoryBadge';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { EmptyState } from '../../components/EmptyState';
import { ErrorAlert } from '../../components/ErrorAlert';
import { EventForm } from '../../components/EventForm';
import { PencilIcon, PlusIcon, SeatIcon, TrashIcon } from '../../components/icons';
import { Modal } from '../../components/Modal';
import { useToast } from '../../components/Toast';
import { useAsync } from '../../hooks/useAsync';
import { formatDateTime, formatPrice } from '../../lib/format';

type Dialog =
  | { kind: 'create' }
  | { kind: 'edit'; event: EventItem }
  | { kind: 'seats'; event: EventItem }
  | { kind: 'delete'; event: EventItem }
  | null;

/** Admin console: create, edit and delete events and add seats. */
export function AdminEventsPage() {
  const { notify } = useToast();
  const [includePast, setIncludePast] = useState(false);
  const [dialog, setDialog] = useState<Dialog>(null);
  const { data: events, error, loading, reload, setData } = useAsync(
    () => (includePast ? eventsApi.search({ from: '1970-01-01T00:00:00.000Z' }) : eventsApi.listUpcoming()),
    [includePast],
  );

  const close = () => setDialog(null);
  const replace = (updated: EventItem) => setData((all = []) => all.map((e) => (e.id === updated.id ? updated : e)));

  const create = async (input: EventInput | Partial<EventInput>) => {
    const created = await eventsApi.create(input as EventInput);
    notify({ tone: 'success', title: 'Event created', description: created.name });
    close();
    reload();
  };
  const update = (event: EventItem) => async (patch: Partial<EventInput>) => {
    replace(await eventsApi.update(event.id, patch));
    notify({ tone: 'success', title: 'Event updated', description: event.name });
    close();
  };
  const addSeats = (event: EventItem) => async (seats: number) => {
    replace(await eventsApi.addSeats(event.id, seats));
    notify({ tone: 'success', title: `Added ${seats} ${seats === 1 ? 'seat' : 'seats'}`, description: event.name });
    close();
  };
  const remove = async (event: EventItem) => {
    try {
      await eventsApi.remove(event.id);
      setData((all = []) => all.filter((e) => e.id !== event.id));
      notify({ tone: 'success', title: 'Event deleted', description: event.name });
    } catch (err) {
      notify({ tone: 'error', title: 'Could not delete event', description: err instanceof ApiError ? err.message : undefined });
    } finally {
      close();
    }
  };

  const now = Date.now();
  const totalSeats = events?.reduce((sum, e) => sum + e.seatsAvailable, 0) ?? 0;
  const soldOut = events?.filter((e) => e.seatsAvailable === 0).length ?? 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold tracking-wide text-indigo-600 uppercase">Admin</p>
          <h1 className="font-display text-3xl font-semibold text-slate-900">Manage events</h1>
          <p className="mt-1 text-slate-600">Create, update and remove events, and release more seats.</p>
        </div>
        <button type="button" className="btn-primary" onClick={() => setDialog({ kind: 'create' })}>
          <PlusIcon className="h-4 w-4" /> New event
        </button>
      </header>

      <dl className="mt-8 grid grid-cols-3 gap-3 sm:max-w-lg">
        {[
          ['Events', events?.length ?? 0],
          ['Seats available', totalSeats.toLocaleString('en-IN')],
          ['Sold out', soldOut],
        ].map(([label, value]) => (
          <div key={label} className="card px-4 py-3">
            <dt className="text-xs text-slate-500">{label}</dt>
            <dd className="font-display text-2xl font-semibold text-slate-900">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-8 flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold">{includePast ? 'All events' : 'Upcoming events'}</h2>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-slate-300 accent-indigo-600"
            checked={includePast}
            onChange={(e) => setIncludePast(e.target.checked)}
          />
          Include past events
        </label>
      </div>

      <div className="mt-4">
        {error ? (
          <div className="space-y-3">
            <ErrorAlert message={error} />
            <button type="button" className="btn-secondary" onClick={reload}>
              Try again
            </button>
          </div>
        ) : loading && !events ? (
          <div className="h-64 animate-pulse rounded-2xl bg-slate-200/70" aria-label="Loading events" />
        ) : events && events.length === 0 ? (
          <EmptyState emoji="🗓️" title="No events yet">
            Create your first event to open bookings.
          </EmptyState>
        ) : (
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/80 text-xs tracking-wide text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3 font-semibold">Event</th>
                  <th className="px-5 py-3 font-semibold">Date</th>
                  <th className="px-5 py-3 font-semibold">Category</th>
                  <th className="px-5 py-3 text-right font-semibold">Price</th>
                  <th className="px-5 py-3 text-right font-semibold">Seats</th>
                  <th className="px-5 py-3 text-right font-semibold">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {events?.map((event) => {
                  const past = new Date(event.startsAt).getTime() <= now;
                  return (
                    <tr key={event.id} className="transition hover:bg-slate-50/60">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900">{event.name}</p>
                        <p className="text-xs text-slate-500">
                          <span className="font-mono">{event.code}</span> · {event.venue}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap text-slate-600">
                        {formatDateTime(event.startsAt)}
                        {past && <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500">Past</span>}
                      </td>
                      <td className="px-5 py-3.5">
                        <CategoryBadge category={event.category} />
                      </td>
                      <td className="px-5 py-3.5 text-right font-medium whitespace-nowrap">{formatPrice(event.price)}</td>
                      <td className="px-5 py-3.5 text-right">
                        {event.seatsAvailable === 0 ? (
                          <span className="rounded-full bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-600">Sold out</span>
                        ) : (
                          <span className="font-medium">{event.seatsAvailable.toLocaleString('en-IN')}</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex justify-end gap-1">
                          <button type="button" className="btn-ghost p-2" onClick={() => setDialog({ kind: 'edit', event })} aria-label={`Edit ${event.name}`} title="Edit">
                            <PencilIcon className="h-4 w-4" />
                          </button>
                          <button type="button" className="btn-ghost p-2" onClick={() => setDialog({ kind: 'seats', event })} aria-label={`Add seats to ${event.name}`} title="Add seats">
                            <SeatIcon className="h-4 w-4" />
                          </button>
                          <button type="button" className="btn-ghost p-2 hover:bg-rose-50 hover:text-rose-600" onClick={() => setDialog({ kind: 'delete', event })} aria-label={`Delete ${event.name}`} title="Delete">
                            <TrashIcon className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {dialog?.kind === 'create' && (
        <Modal title="New event" onClose={close} size="lg">
          <EventForm onSubmit={create} onCancel={close} />
        </Modal>
      )}
      {dialog?.kind === 'edit' && (
        <Modal title="Edit event" description={dialog.event.name} onClose={close} size="lg">
          <EventForm event={dialog.event} onSubmit={update(dialog.event)} onCancel={close} />
        </Modal>
      )}
      {dialog?.kind === 'seats' && <AddSeatsDialog event={dialog.event} onAdd={addSeats(dialog.event)} onClose={close} />}
      {dialog?.kind === 'delete' && (
        <ConfirmDialog title="Delete event?" confirmLabel="Delete event" cancelLabel="Keep event" onConfirm={() => remove(dialog.event)} onClose={close}>
          <strong>{dialog.event.name}</strong> and all of its bookings will be permanently removed. This can't be undone.
        </ConfirmDialog>
      )}
    </div>
  );
}
