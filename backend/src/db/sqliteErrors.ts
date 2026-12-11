/** SQLITE_CONSTRAINT_UNIQUE extended result code. */
const SQLITE_CONSTRAINT_UNIQUE = 2067;

/** True when `error` is SQLite rejecting a write because of a UNIQUE constraint. */
export function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    (error as { errcode?: number }).errcode === SQLITE_CONSTRAINT_UNIQUE
  );
}
