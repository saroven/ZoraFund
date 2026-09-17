import { describe, expect, it } from 'vitest';
import { getErrorMessage, getFieldErrors } from './errorMessage';

describe('Error Message Utilities', () => {
  describe('getErrorMessage', () => {
    it('returns the fallback for nullish and non-object errors', () => {
      expect(getErrorMessage(null)).toBe('An unexpected error occurred.');
      expect(getErrorMessage(undefined)).toBe('An unexpected error occurred.');
      expect(getErrorMessage(null, 'Custom')).toBe('Custom');
      expect(getErrorMessage(42, 'Custom')).toBe('Custom');
    });

    it('returns string errors directly', () => {
      expect(getErrorMessage('Boom', 'Fallback')).toBe('Boom');
      expect(getErrorMessage('', 'Fallback')).toBe('Fallback');
    });

    it('prefers the first Laravel validation field error', () => {
      expect(
        getErrorMessage({ errors: { email: ['Email is invalid.'] } }, 'Fallback')
      ).toBe('Email is invalid.');
      expect(
        getErrorMessage({ errors: { email: 'Email is invalid.' } }, 'Fallback')
      ).toBe('Email is invalid.');
    });

    it('falls back to err.message when no validation bag applies', () => {
      expect(getErrorMessage(new Error('Network down'), 'Fallback')).toBe('Network down');
      expect(getErrorMessage({ errors: {} }, 'Fallback')).toBe('Fallback');
      expect(getErrorMessage({}, 'Fallback')).toBe('Fallback');
    });
  });

  describe('getFieldErrors', () => {
    it('maps Laravel 422 bags to field messages', () => {
      expect(
        getFieldErrors({ errors: { email: ['Bad email.'], password: 'Too short.' } })
      ).toEqual({ email: 'Bad email.', password: 'Too short.' });
    });

    it('returns null when no usable bag exists', () => {
      expect(getFieldErrors(null)).toBeNull();
      expect(getFieldErrors(new Error('x'))).toBeNull();
      expect(getFieldErrors({ errors: {} })).toBeNull();
      expect(getFieldErrors({ message: 'x' })).toBeNull();
    });
  });
});
