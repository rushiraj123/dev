import type { ReactNode } from 'react';
import type { EventItem } from '../api/types';
import { getBookability, seatsLabel } from '../lib/eventStatus';
import { dateBadge, formatDateTime, formatPrice } from '../lib/format';
import { CATEGORY_STYLES, CategoryBadge } from './CategoryBadge';
import { ClockIcon, MapPinIcon, TicketIcon } from './icons';

interface EventCardProps {
  event: EventItem;
  /** Injected for deterministic rendering in tests. */
  now?: Date;
  /** When omitted, no Book button is shown. */
  onBook?: (event: EventItem) => void;
  /** Extra controls (e.g. admin actions) rendered under the ticket stub. */
  actions?: ReactNode;
}

const SEATS_TONE = {
  none: 'text-rose-600',
  low: 'text-amber-600',
  plenty: 'text-emerald-600',
};

/** An event rendered as a tear-off ticket. */
export function EventCard({ event, now = new Date(), onBook, actions }: EventCardProps) {
  const bookability = getBookability(event, now);
  const seats = seatsLabel(event.seatsAvailable);
  const badge = dateBadge(event.startsAt);
  const style = CATEGORY_STYLES[event.category] ?? CATEGORY_STYLES.other;

  return (
    <article className="group flex animate-slide-up flex-col overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-200/80 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-indigo-900/10">
      <div className={`relative h-28 bg-gradient-to-br ${style.gradient} px-5 pt-4`}>
        <div className="pointer-events-none absolute inset-0 opacity-25 [background-image:radial-gradient(circle_at_1px_1px,white_1px,transparent_0)] [background-size:14px_14px]" />
        <span aria-hidden="true" className="absolute -right-2 -bottom-4 text-7xl opacity-30 transition duration-500 group-hover:scale-110 group-hover:rotate-6">
          {style.emoji}
        </span>
        <div className="relative flex items-start justify-between">
          <CategoryBadge category={event.category} className="bg-white/90 shadow-sm" />
          <span className="rounded-md bg-black/15 px-2 py-0.5 font-mono text-[11px] tracking-wider text-white/90">{event.code}</span>
        </div>
        <div className="absolute -bottom-7 left-5 flex w-16 flex-col items-center rounded-2xl bg-white py-1.5 shadow-lg ring-1 ring-slate-100">
          <span className="text-[10px] font-bold tracking-widest text-rose-500">{badge.month}</span>
          <span className="font-display text-2xl leading-none font-bold text-slate-900">{badge.day}</span>
          <span className="text-[10px] text-slate-500">{badge.weekday}</span>
        </div>
      </div>

      <div className="flex-1 px-5 pt-10 pb-4">
        <h3 className="font-display text-lg leading-snug font-semibold text-slate-900">{event.name}</h3>
        <p className="mt-2 flex items-center gap-1.5 text-sm text-slate-600">
          <MapPinIcon className="h-4 w-4 shrink-0 text-slate-400" />
          <span className="truncate">{event.venue}</span>
        </p>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600">
          <ClockIcon className="h-4 w-4 shrink-0 text-slate-400" />
          <time dateTime={event.startsAt}>{formatDateTime(event.startsAt)}</time>
        </p>
      </div>

      <div className="relative flex items-center justify-between gap-3 border-t-2 border-dashed border-slate-200 px-5 py-4">
        <span aria-hidden="true" className="absolute -top-3 -left-3 h-6 w-6 rounded-full bg-slate-50 ring-1 ring-slate-200/80" />
        <span aria-hidden="true" className="absolute -top-3 -right-3 h-6 w-6 rounded-full bg-slate-50 ring-1 ring-slate-200/80" />
        <div>
          <p className="font-display text-xl font-bold text-slate-900">{formatPrice(event.price)}</p>
          <p className={`text-xs font-medium ${SEATS_TONE[seats.level]}`}>{seats.text}</p>
        </div>
        {onBook && (
          <button
            type="button"
            className="btn-primary"
            disabled={!bookability.canBook}
            onClick={() => onBook(event)}
            aria-label={bookability.canBook ? `Book ${event.name}` : `${bookability.label}: ${event.name}`}
          >
            {bookability.canBook && <TicketIcon className="h-4 w-4" />}
            {bookability.label}
          </button>
        )}
      </div>
      {actions && <div className="flex flex-wrap gap-2 border-t border-slate-100 bg-slate-50/60 px-5 py-3">{actions}</div>}
    </article>
  );
}
