import { useState, type FormEvent } from 'react';
import { EVENT_CATEGORIES, type EventCategory } from '../api/types';
import { CATEGORY_STYLES } from './CategoryBadge';
import { SearchIcon, SlidersIcon } from './icons';

/** Filter values as typed in the form; dates are "YYYY-MM-DD" in local time. */
export interface FilterValues {
  name: string;
  venue: string;
  category: EventCategory | '';
  fromDate: string;
  toDate: string;
  minPrice: string;
  maxPrice: string;
}

export const EMPTY_FILTERS: FilterValues = { name: '', venue: '', category: '', fromDate: '', toDate: '', minPrice: '', maxPrice: '' };

export const hasActiveFilters = (f: FilterValues) => Object.values(f).some((v) => v.trim() !== '');

interface EventFiltersProps {
  value: FilterValues;
  onApply: (filters: FilterValues) => void;
}

/** Search bar, one-click category chips and an expandable panel for venue, dates and prices. */
export function EventFilters({ value, onApply }: EventFiltersProps) {
  const [draft, setDraft] = useState<FilterValues>(value);
  const [expanded, setExpanded] = useState(false);
  const [synced, setSynced] = useState(value);

  // Keep the form in sync when the parent resets the filters.
  if (synced !== value) {
    setSynced(value);
    setDraft(value);
  }

  const set = (key: keyof FilterValues) => (e: { target: { value: string } }) => setDraft((d) => ({ ...d, [key]: e.target.value }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onApply(draft);
  };

  const pickCategory = (category: EventCategory | '') => {
    const next = { ...draft, category };
    setDraft(next);
    onApply(next);
  };

  const panelFilterCount = [draft.venue, draft.fromDate, draft.toDate, draft.minPrice, draft.maxPrice].filter(Boolean).length;

  return (
    <form onSubmit={submit} className="w-full" role="search">
      <div className="flex flex-col gap-2 rounded-2xl bg-white/95 p-2 shadow-2xl shadow-indigo-950/20 ring-1 ring-white/20 sm:flex-row">
        <label className="flex flex-1 items-center gap-3 px-3">
          <SearchIcon className="h-5 w-5 shrink-0 text-slate-400" />
          <span className="sr-only">Search events by name</span>
          <input
            type="search"
            value={draft.name}
            onChange={set('name')}
            placeholder="Search events by name…"
            className="w-full bg-transparent py-2.5 text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
        </label>
        <div className="flex gap-2">
          <button
            type="button"
            className="btn-ghost flex-1 sm:flex-none"
            aria-expanded={expanded}
            aria-controls="more-filters"
            onClick={() => setExpanded((x) => !x)}
          >
            <SlidersIcon className="h-4 w-4" />
            More filters
            {panelFilterCount > 0 && (
              <span className="rounded-full bg-indigo-600 px-1.5 text-xs text-white">{panelFilterCount}</span>
            )}
          </button>
          <button type="submit" className="btn-primary flex-1 px-6 sm:flex-none">
            Search
          </button>
        </div>
      </div>

      {expanded && (
        <div id="more-filters" className="mt-3 grid animate-slide-up gap-3 rounded-2xl bg-white p-4 shadow-xl ring-1 ring-slate-200 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label htmlFor="filter-venue" className="field-label">Venue</label>
            <input id="filter-venue" className="field-input" value={draft.venue} onChange={set('venue')} placeholder="e.g. Stadium" />
          </div>
          <div>
            <label htmlFor="filter-from" className="field-label">From date</label>
            <input id="filter-from" type="date" className="field-input" value={draft.fromDate} onChange={set('fromDate')} />
          </div>
          <div>
            <label htmlFor="filter-to" className="field-label">To date</label>
            <input id="filter-to" type="date" className="field-input" value={draft.toDate} min={draft.fromDate || undefined} onChange={set('toDate')} />
          </div>
          <div>
            <label htmlFor="filter-min" className="field-label">Min price (₹)</label>
            <input id="filter-min" type="number" min={0} step="0.01" inputMode="decimal" className="field-input" value={draft.minPrice} onChange={set('minPrice')} placeholder="0" />
          </div>
          <div>
            <label htmlFor="filter-max" className="field-label">Max price (₹)</label>
            <input id="filter-max" type="number" min={0} step="0.01" inputMode="decimal" className="field-input" value={draft.maxPrice} onChange={set('maxPrice')} placeholder="Any" />
          </div>
        </div>
      )}

      <div className="mt-4 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]" aria-label="Filter by category">
        {(['', ...EVENT_CATEGORIES] as const).map((category) => {
          const active = draft.category === category;
          return (
            <button
              key={category || 'all'}
              type="button"
              aria-pressed={active}
              onClick={() => pickCategory(category)}
              className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition ${
                active ? 'bg-white text-indigo-700 shadow-lg' : 'bg-white/10 text-white/85 ring-1 ring-white/20 hover:bg-white/20'
              }`}
            >
              {category === '' ? 'All' : CATEGORY_STYLES[category].label}
            </button>
          );
        })}
      </div>
    </form>
  );
}
