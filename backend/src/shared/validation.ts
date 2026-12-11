import type { z } from 'zod';
import { ValidationError } from './errors.js';

/**
 * Parses untrusted input with a Zod schema. Unknown fields are dropped by the
 * schema, which is what stops mass assignment (for example a `role` field).
 */
export function parseInput<T extends z.ZodType>(schema: T, input: unknown, message: string): z.infer<T> {
  const result = schema.safeParse(input);
  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.join('.') || 'body',
      message: issue.message,
    }));
    throw new ValidationError(message, details);
  }
  return result.data;
}
