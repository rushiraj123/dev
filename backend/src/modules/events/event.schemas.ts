import { z } from 'zod';
import { EVENT_CATEGORIES } from './event.types.js';

const requiredText = (label: string, max: number) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(1, `${label} is required`)
    .max(max, `${label} must be at most ${max} characters`);

const hasAtMostTwoDecimals = (value: number) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-6;

export const eventFields = {
  code: z
    .string({ error: 'Event code is required' })
    .trim()
    .toUpperCase()
    .pipe(
      z
        .string()
        .regex(/^[A-Z0-9][A-Z0-9_-]{1,19}$/, 'Event code must be 2-20 letters, digits, "-" or "_"'),
    ),
  name: requiredText('Name', 120),
  venue: requiredText('Venue', 120),
  category: z.enum(EVENT_CATEGORIES, { error: `Category must be one of: ${EVENT_CATEGORIES.join(', ')}` }),
  startsAt: z
    .iso.datetime({ offset: true, error: 'Date and time must be an ISO-8601 timestamp with a time zone' })
    .transform((value) => new Date(value).toISOString()),
  price: z
    .number({ error: 'Price must be a number' })
    .min(0, 'Price cannot be negative')
    .max(1_000_000, 'Price is too high')
    .refine(hasAtMostTwoDecimals, 'Price can have at most 2 decimal places'),
  seatsAvailable: z
    .number({ error: 'Seats available must be a number' })
    .int('Seats available must be a whole number')
    .min(0, 'Seats available cannot be negative')
    .max(1_000_000, 'Seats available is too high'),
};

export const createEventSchema = z.object(eventFields);

export type CreateEventInput = z.infer<typeof createEventSchema>;

/** PUT accepts any subset of the event's fields, but at least one. */
export const updateEventSchema = createEventSchema
  .partial()
  .refine((patch) => Object.values(patch).some((value) => value !== undefined), {
    message: 'Provide at least one field to update',
  });

export type UpdateEventInput = z.infer<typeof updateEventSchema>;

export const addSeatsSchema = z.object({
  seats: z
    .number({ error: 'Seats must be a whole number of at least 1' })
    .int('Seats must be a whole number of at least 1')
    .min(1, 'Seats must be a whole number of at least 1')
    .max(1_000_000, 'Seats is too high'),
});

// ---------------------------------------------------------------------------
// Search query (?name=&venue=&category=&from=&to=&minPrice=&maxPrice=)
// ---------------------------------------------------------------------------

/** Treats `?name=` (blank) the same as the parameter being absent. */
const blankToUndefined = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;
const optionalParam = <T extends z.ZodType>(schema: T) => z.preprocess(blankToUndefined, schema.optional());

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const isoDateTime = z.iso.datetime({ offset: true });

function isValidDateOnly(value: string): boolean {
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

/**
 * Accepts `YYYY-MM-DD` (a whole UTC day) or a full ISO timestamp. A date-only
 * value becomes the start of that day for `from` and the end of it for `to`,
 * so `to=2030-02-15` includes events on the 15th.
 */
const dateParam = (label: string, boundary: 'start' | 'end') =>
  z
    .string()
    .trim()
    .refine(
      (value) => (DATE_ONLY.test(value) ? isValidDateOnly(value) : isoDateTime.safeParse(value).success),
      `${label} must be a date (YYYY-MM-DD) or an ISO-8601 timestamp`,
    )
    .transform((value) => {
      if (DATE_ONLY.test(value)) {
        return `${value}T${boundary === 'start' ? '00:00:00.000' : '23:59:59.999'}Z`;
      }
      return new Date(value).toISOString();
    });

const priceParam = (label: string) =>
  z
    .string()
    .trim()
    .regex(/^\d+(\.\d{1,2})?$/, `${label} must be a non-negative amount`)
    .transform(Number);

export const searchEventsSchema = z
  .object({
    name: optionalParam(z.string().trim().max(120)),
    venue: optionalParam(z.string().trim().max(120)),
    category: optionalParam(eventFields.category),
    from: optionalParam(dateParam('from', 'start')),
    to: optionalParam(dateParam('to', 'end')),
    minPrice: optionalParam(priceParam('minPrice')),
    maxPrice: optionalParam(priceParam('maxPrice')),
  })
  .superRefine((query, ctx) => {
    if (query.minPrice !== undefined && query.maxPrice !== undefined && query.minPrice > query.maxPrice) {
      ctx.addIssue({ code: 'custom', path: ['minPrice'], message: 'minPrice cannot be greater than maxPrice' });
    }
    if (query.from !== undefined && query.to !== undefined && query.from > query.to) {
      ctx.addIssue({ code: 'custom', path: ['from'], message: '"from" must be on or before "to"' });
    }
  });

export type SearchEventsQuery = z.infer<typeof searchEventsSchema>;
