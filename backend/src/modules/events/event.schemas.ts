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
