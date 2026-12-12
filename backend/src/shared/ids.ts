import { NotFoundError } from './errors.js';

const MAX_INT = 2_147_483_647; // Postgres INTEGER

/**
 * Reads an id from a URL segment. Anything that is not a positive whole
 * number can't name a record, so it is "not found" rather than a crash.
 */
export function parseId(value: unknown, message: string): number {
  if (typeof value !== 'string' || !/^\d{1,10}$/.test(value)) throw new NotFoundError(message);
  const id = Number(value);
  if (id < 1 || id > MAX_INT) throw new NotFoundError(message);
  return id;
}
