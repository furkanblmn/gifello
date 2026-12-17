import { ParseIntPipe } from '@nestjs/common';

/**
 * Query params are read one by one (not as a DTO) so unknown parameters such
 * as cache-busters keep being ignored, as before, instead of returning 400.
 */
export const optionalIntQuery = () => new ParseIntPipe({ optional: true });

export function clampLimit(
  limit: number | undefined,
  fallback: number,
  max: number,
): number {
  if (!limit || limit < 1) {
    return fallback;
  }

  return Math.min(limit, max);
}

export function positiveCursor(cursor: number | undefined): number | undefined {
  return cursor && cursor > 0 ? cursor : undefined;
}
