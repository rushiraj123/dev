import type { z } from 'zod';
import { ValidationError } from '../errors.js';

export interface FieldIssue {
  field: string;
  message: string;
}

/**
 * Validates `input` against a zod schema and returns the parsed value, or
 * throws a ValidationError listing every offending field.
 */
export function parseWith<S extends z.ZodType>(schema: S, input: unknown): z.output<S> {
  const result = schema.safeParse(input ?? {});
  if (result.success) {
    return result.data;
  }
  const details: FieldIssue[] = result.error.issues.map((issue) => ({
    field: issue.path.length > 0 ? issue.path.join('.') : 'body',
    message: issue.message,
  }));
  throw new ValidationError(details.map((d) => d.message).join('; '), details);
}
