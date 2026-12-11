import { NotFoundError } from '../errors.js';

/**
 * Parses a positive integer route parameter. Anything else cannot identify a
 * stored resource, so it is reported as "not found" rather than a bad request.
 */
export function parseIdParam(value: string | string[] | undefined, resource: string): number {
  const id = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : NaN;
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new NotFoundError(`${resource} not found`);
  }
  return id;
}
