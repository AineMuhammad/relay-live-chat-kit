const UNIQUE_VIOLATION = "23505";

/** Drizzle wraps driver errors, so the Postgres code may sit on `cause`. */
export function isUniqueViolation(error: unknown): boolean {
  const e = error as { code?: string; cause?: { code?: string } } | null;
  return e?.code === UNIQUE_VIOLATION || e?.cause?.code === UNIQUE_VIOLATION;
}
