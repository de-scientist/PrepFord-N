/**
 * Development-only diagnostic logger.
 * Suppresses verbose trace output in production while keeping dev diagnostics intact.
 */
export function devLog(...args: unknown[]): void {
  if (process.env.NODE_ENV !== "production") {
    console.log(...args);
  }
}
