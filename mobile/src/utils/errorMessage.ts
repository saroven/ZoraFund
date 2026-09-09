/**
 * Utility to extract a clean, user-friendly error message from an API error,
 * prioritizing specific Laravel 422 validation field errors when present.
 */
export function getErrorMessage(err: any, fallback = 'An unexpected error occurred.'): string {
  if (!err) return fallback;

  // Check for Laravel validation error dictionary { errors: { field: ['message'] } }
  if (err.errors && typeof err.errors === 'object') {
    const keys = Object.keys(err.errors);
    if (keys.length > 0) {
      const firstField = err.errors[keys[0]];
      if (Array.isArray(firstField) && firstField.length > 0) {
        return firstField[0];
      }
      if (typeof firstField === 'string') {
        return firstField;
      }
    }
  }

  return err.message || fallback;
}
