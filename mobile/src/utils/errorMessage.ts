/**
 * Utility to extract a clean, user-friendly error message from an API error,
 * prioritizing specific Laravel 422 validation field errors when present.
 */
export interface ValidationErrorBag {
  errors?: Record<string, string[] | string | undefined>;
}

/** Extracts a field→message map from a Laravel 422 error, or null. */
export function getFieldErrors(err: unknown): Record<string, string> | null {
  if (!err || typeof err !== 'object') return null;
  const bag = (err as ValidationErrorBag).errors;
  if (!bag || typeof bag !== 'object') return null;
  const mapped: Record<string, string> = {};
  for (const key of Object.keys(bag)) {
    const first = bag[key];
    mapped[key] = Array.isArray(first) ? first[0] ?? '' : first ?? '';
  }
  return Object.keys(mapped).length > 0 ? mapped : null;
}

export function getErrorMessage(err: unknown, fallback = 'An unexpected error occurred.'): string {
  if (!err) return fallback;
  if (typeof err === 'string') return err || fallback;
  if (typeof err !== 'object') return fallback;

  const record = err as Record<string, unknown> & ValidationErrorBag;

  // Check for Laravel validation error dictionary { errors: { field: ['message'] } }
  const bag = record.errors;
  if (bag && typeof bag === 'object') {
    const keys = Object.keys(bag);
    if (keys.length > 0) {
      const firstField = bag[keys[0]];
      if (Array.isArray(firstField) && firstField.length > 0 && typeof firstField[0] === 'string') {
        return firstField[0];
      }
      if (typeof firstField === 'string' && firstField) {
        return firstField;
      }
    }
  }

  return typeof record.message === 'string' && record.message ? record.message : fallback;
}
