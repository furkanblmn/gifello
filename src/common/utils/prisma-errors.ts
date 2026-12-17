import { Prisma } from '@prisma/client';

/** True for unique-constraint violations (e.g. a double tap racing itself). */
export function isUniqueViolation(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  );
}

/** True when MySQL picked this transaction as a deadlock/write-conflict victim. */
export function isWriteConflict(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2034'
  );
}

/**
 * Runs `action`; if it loses a race on a unique key (P2002), runs `fallback`
 * instead so double taps return the current state rather than a 500.
 * Deadlock victims (P2034, common for parallel inserts on InnoDB) are retried.
 */
export async function onDuplicate<T>(
  action: () => Promise<T>,
  fallback: () => Promise<T>,
  retries = 3,
): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await action();
    } catch (error) {
      if (isUniqueViolation(error)) {
        return fallback();
      }
      if (isWriteConflict(error) && attempt < retries) {
        await new Promise((resolve) => setTimeout(resolve, 20 * (attempt + 1)));
        continue;
      }
      throw error;
    }
  }
}
