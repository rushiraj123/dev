import { useState, type FormEvent } from 'react';
import { ApiError } from '../api/client';
import { EVENT_CATEGORIES, type EventCategory, type EventInput, type EventItem } from '../api/types';
import { fromDateTimeLocal, toDateTimeLocal } from '../lib/datetime';
import { CATEGORY_STYLES } from './CategoryBadge';
import { ErrorAlert } from './ErrorAlert';
import { FormField } from './FormField';

type FieldName = keyof EventInput;
type FormValues = Record<FieldName, string>;
type FieldErrors = Partial<Record<FieldName, string>>;

interface EventFormProps {
  /** The event being edited; omit to create a new one. */
  event?: EventItem;
  /** Receives a full EventInput when creating, or only the changed fields when editing. */
  onSubmit: (input: EventInput | Partial<EventInput>) => Promise<unknown>;
  onCancel: () => void;
}

const toFormValues = (event?: EventItem): FormValues => ({
  code: event?.code ?? '',
  name: event?.name ?? '',
  venue: event?.venue ?? '',
  category: event?.category ?? '',
  startsAt: event ? toDateTimeLocal(event.startsAt) : '',
  price: event ? String(event.price) : '',
  seatsAvailable: event ? String(event.seatsAvailable) : '',
});

const toInput = (v: FormValues): EventInput => ({
  code: v.code.trim().toUpperCase(),
  name: v.name.trim(),
  venue: v.venue.trim(),
  category: v.category as EventCategory,
  startsAt: fromDateTimeLocal(v.startsAt),
  price: Number(v.price),
  seatsAvailable: Number(v.seatsAvailable),
});

/** Mirrors the API's rules so most mistakes are caught before a round-trip. */
function validate(v: FormValues, original: FormValues | null): FieldErrors {
  const errors: FieldErrors = {};
  if (!v.code.trim()) errors.code = 'Event code is required';
  else if (!/^[A-Za-z0-9][A-Za-z0-9_-]{1,19}$/.test(v.code.trim())) errors.code = 'Use 2-20 letters, digits, "-" or "_"';
  if (!v.name.trim()) errors.name = 'Name is required';
  if (!v.venue.trim()) errors.venue = 'Venue is required';
  if (!v.category) errors.category = 'Category is required';

  if (!v.startsAt) errors.startsAt = 'Date and time is required';
  else if (v.startsAt !== original?.startsAt && new Date(v.startsAt).getTime() <= Date.now()) {
    errors.startsAt = 'Date and time must be in the future';
  }

  if (v.price.trim() === '') errors.price = 'Price is required';
  else if (Number.isNaN(Number(v.price))) errors.price = 'Price must be a number';
  else if (Number(v.price) < 0) errors.price = 'Price cannot be negative';
  else if (!/^\d+(\.\d{1,2})?$/.test(v.price.trim())) errors.price = 'Use at most 2 decimal places';

  if (v.seatsAvailable.trim() === '') errors.seatsAvailable = 'Seats available is required';
  else if (!/^\d+$/.test(v.seatsAvailable.trim())) errors.seatsAvailable = 'Seats must be a whole number (0 or more)';
  return errors;
}

/** Only the fields that differ from the original event. */
function changedFields(values: FormValues, original: FormValues): Partial<EventInput> {
  const input = toInput(values);
  const before = toInput(original);
  const patch: Partial<EventInput> = {};
  (Object.keys(input) as FieldName[]).forEach((key) => {
    const changed = key === 'startsAt' ? values.startsAt !== original.startsAt : input[key] !== before[key];
    if (changed) (patch as Record<string, unknown>)[key] = input[key];
  });
  return patch;
}

export function EventForm({ event, onSubmit, onCancel }: EventFormProps) {
  const original = event ? toFormValues(event) : null;
  const [values, setValues] = useState<FormValues>(() => toFormValues(event));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const set = (field: FieldName) => (e: { target: { value: string } }) => {
    setValues((v) => ({ ...v, [field]: e.target.value }));
    setErrors((errs) => ({ ...errs, [field]: undefined }));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const found = validate(values, original);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const payload = original ? changedFields(values, original) : toInput(values);
    if (Object.keys(payload).length === 0) {
      setFormError('Nothing to save: change a field first.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(payload);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'DUPLICATE_EVENT_CODE') {
        setErrors({ code: err.message });
      } else if (err instanceof ApiError && err.details.length > 0) {
        setErrors(err.fieldErrors() as FieldErrors);
      } else {
        setFormError(err instanceof ApiError ? err.message : 'Could not save the event. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      {formError && <ErrorAlert message={formError} />}
      <div className="grid gap-4 sm:grid-cols-3">
        <FormField label="Event code" value={values.code} onChange={set('code')} error={errors.code} placeholder="JAZZ-01" className="sm:col-span-1" />
        <FormField label="Name" value={values.name} onChange={set('name')} error={errors.name} placeholder="Jazz by the Bay" className="sm:col-span-2" />
      </div>
      <FormField label="Venue" value={values.venue} onChange={set('venue')} error={errors.venue} placeholder="Marine Drive Amphitheatre, Mumbai" />
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="event-category" className="field-label">Category</label>
          <select
            id="event-category"
            className="field-input"
            value={values.category}
            onChange={set('category')}
            aria-invalid={!!errors.category}
            aria-describedby={errors.category ? 'event-category-message' : undefined}
          >
            <option value="" disabled>
              Choose a category
            </option>
            {EVENT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {CATEGORY_STYLES[c].label}
              </option>
            ))}
          </select>
          {errors.category && (
            <p id="event-category-message" className="mt-1.5 text-xs text-rose-600">{errors.category}</p>
          )}
        </div>
        <FormField label="Date and time" type="datetime-local" value={values.startsAt} onChange={set('startsAt')} error={errors.startsAt} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Ticket price (₹)" inputMode="decimal" value={values.price} onChange={set('price')} error={errors.price} placeholder="999" hint="Use 0 for free events." />
        <FormField label="Seats available" inputMode="numeric" value={values.seatsAvailable} onChange={set('seatsAvailable')} error={errors.seatsAvailable} placeholder="100" />
      </div>
      <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
        <button type="button" className="btn-secondary" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting ? 'Saving…' : event ? 'Save changes' : 'Create event'}
        </button>
      </div>
    </form>
  );
}
