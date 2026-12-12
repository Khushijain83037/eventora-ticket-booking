import { z } from 'zod';

export const bookSchema = z.object({
  tickets: z
    .number({ error: 'Tickets must be a number' })
    .int({ error: 'Tickets must be a whole number' })
    .min(1, { error: 'Book at least 1 ticket' })
    .max(1_000_000, { error: 'That is more tickets than any event has' }),
});
