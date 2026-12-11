import { z } from 'zod';

export const bookTicketsSchema = z.object({
  tickets: z
    .number({ error: 'Tickets must be a whole number of at least 1' })
    .int('Tickets must be a whole number of at least 1')
    .min(1, 'Tickets must be a whole number of at least 1'),
});

export type BookTicketsInput = z.infer<typeof bookTicketsSchema>;
