import { describe, expect, it } from 'vitest';
import {
  validateAmountText,
  validateIntText,
  validateDateOrder,
  validateTransferAccounts,
  parseValidatedAmount,
  AMOUNT_MAX,
} from './moneyValidation';

describe('moneyValidation (mirrors backend FormRequest rules)', () => {
  describe('validateAmountText', () => {
    it('requires a value by default', () => {
      expect(validateAmountText('')).toBe('Amount is required.');
      expect(validateAmountText('   ')).toBe('Amount is required.');
      expect(validateAmountText('', { optional: true })).toBeNull();
    });

    it('rejects garbage instead of coercing to zero', () => {
      expect(validateAmountText('abc')).not.toBeNull();
      expect(validateAmountText('--12')).not.toBeNull();
      expect(validateAmountText('12.34.56')).not.toBeNull();
      expect(validateAmountText('Infinity')).not.toBeNull();
    });

    it.each(['.', '1.2.3', '--12', 'abc12', '1e3', '1,2,3', '12,34.56'])('rejects malformed %s even when zero is allowed', (raw) => {
      expect(validateAmountText(raw, { min: 0 })).not.toBeNull();
    });

    it('distinguishes valid zero from malformed input', () => {
      expect(validateAmountText('0.00', { min: 0 })).toBeNull();
      expect(validateAmountText('0.00')).not.toBeNull();
    });

    it('enforces the backend min of 0.01 by default', () => {
      expect(validateAmountText('0')).not.toBeNull();
      expect(validateAmountText('0.001')).not.toBeNull();
      expect(validateAmountText('0.01')).toBeNull();
      expect(validateAmountText('-5')).not.toBeNull();
    });

    it('supports custom min/max (goal target min 1, rate 0-100)', () => {
      expect(validateAmountText('0.5', { label: 'Target amount', min: 1 })).not.toBeNull();
      expect(validateAmountText('1', { label: 'Target amount', min: 1 })).toBeNull();
      expect(validateAmountText('101', { label: 'Interest rate', min: 0, max: 100 })).not.toBeNull();
      expect(validateAmountText('15', { label: 'Interest rate', min: 0, max: 100 })).toBeNull();
      expect(validateAmountText('0', { label: 'Current balance', min: 0 })).toBeNull();
    });

    it('enforces the backend ceiling', () => {
      expect(validateAmountText(String(AMOUNT_MAX + 1))).not.toBeNull();
      expect(validateAmountText(String(AMOUNT_MAX))).toBeNull();
    });

    it('accepts grouped/decimal input', () => {
      expect(validateAmountText('1,234.56')).toBeNull();
      expect(validateAmountText('1.234,56')).toBeNull();
    });
  });

  describe('validateIntText', () => {
    it('rejects fractions and enforces range', () => {
      expect(validateIntText('1.5', { min: 1 })).not.toBeNull();
      expect(validateIntText('abc', { min: 0, max: 30 })).not.toBeNull();
      expect(validateIntText('31', { label: 'Reminder days', min: 0, max: 30 })).not.toBeNull();
      expect(validateIntText('7', { label: 'Reminder days', min: 0, max: 30 })).toBeNull();
    });
  });

  describe('validateDateOrder', () => {
    it('rejects end before start (backend after_or_equal rule)', () => {
      expect(validateDateOrder('2026-09-01', '2026-08-01')).not.toBeNull();
      expect(validateDateOrder('2026-09-01', '2026-09-01')).toBeNull();
      expect(validateDateOrder('2026-09-01', '')).toBeNull();
    });
  });

  describe('validateTransferAccounts (backend different:account_id rule)', () => {
    it('requires a destination and distinct accounts for transfers', () => {
      expect(validateTransferAccounts('a1', undefined, true)).toBe(
        'Please select a destination (To) account for transfer.'
      );
      expect(validateTransferAccounts('a1', 'a1', true)).toBe(
        'Source and destination accounts must be different.'
      );
      expect(validateTransferAccounts('a1', 'a2', true)).toBeNull();
    });

    it('is a no-op for non-transfer types', () => {
      expect(validateTransferAccounts('a1', undefined, false)).toBeNull();
      expect(validateTransferAccounts('a1', 'a1', false)).toBeNull();
    });
  });

  describe('parseValidatedAmount', () => {
    it('parses valid input, 0 for empty', () => {
      expect(parseValidatedAmount('1,234.56')).toBe(1234.56);
      expect(parseValidatedAmount('')).toBe(0);
    });
  });
});
