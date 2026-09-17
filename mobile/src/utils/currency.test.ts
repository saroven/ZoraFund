import { describe, expect, it } from 'vitest';
import {
  toMinorUnits,
  fromMinorUnits,
  safeAdd,
  safeSub,
  safeMul,
  safeDiv,
  safePercentOf,
  decimalsForCurrency,
  parseCurrencyString,
  getCurrencySymbol,
  formatCurrency,
  formatNullableCurrency,
  formatCompactNumber,
} from './currency';

describe('Financial Currency & Precision Utilities', () => {
  describe('parseCurrencyString', () => {
    it('parses standard numbers and decimals', () => {
      expect(parseCurrencyString('100')).toBe(100);
      expect(parseCurrencyString('100.50')).toBe(100.5);
      expect(parseCurrencyString('1,234.56')).toBe(1234.56);
    });

    it('parses European format numbers with comma decimals', () => {
      expect(parseCurrencyString('1.234,56')).toBe(1234.56);
      expect(parseCurrencyString('1234,56')).toBe(1234.56);
      expect(parseCurrencyString('50,5')).toBe(50.5);
    });

    it('handles empty and invalid input safely', () => {
      expect(parseCurrencyString('')).toBe(0);
      expect(parseCurrencyString('abc')).toBe(0);
    });

    it('rejects malformed numerics instead of silently truncating', () => {
      expect(parseCurrencyString('--12.34')).toBe(0);
      expect(parseCurrencyString('12.34.56')).toBe(0);
      expect(parseCurrencyString('-')).toBe(0);
      expect(parseCurrencyString('.')).toBe(0);
      expect(parseCurrencyString('Infinity')).toBe(0);
    });

    it('handles accounting parentheses as negative', () => {
      expect(parseCurrencyString('($100)')).toBe(-100);
      expect(parseCurrencyString('(1,234.56)')).toBe(-1234.56);
    });

    it('treats 3-digit comma groups as thousands separators', () => {
      expect(parseCurrencyString('1,234')).toBe(1234);
      expect(parseCurrencyString('1,234,567.89')).toBe(1234567.89);
    });
  });

  describe('toMinorUnits & fromMinorUnits', () => {
    it('converts amounts to minor units without floating point loss', () => {
      expect(toMinorUnits(10.5)).toBe(1050);
      expect(toMinorUnits('10.50')).toBe(1050);
      expect(toMinorUnits('1.234,56')).toBe(123456);
      expect(fromMinorUnits(1050)).toBe(10.5);
    });
  });

  describe('safeAdd & safeSub', () => {
    it('performs precise arithmetic (e.g. 0.1 + 0.2 = 0.3)', () => {
      expect(safeAdd(0.1, 0.2)).toBe(0.3);
      expect(safeSub(0.3, 0.1)).toBe(0.2);
      expect(safeAdd('10.25', '5.75')).toBe(16);
    });
  });

  describe('safeMul & safeDiv & safePercentOf', () => {
    it('multiplies/divides in minor units without float drift', () => {
      expect(safeMul(0.1, 3)).toBe(0.3);
      expect(safeMul(19.99, 3)).toBe(59.97);
      expect(safeDiv(10, 4)).toBe(2.5);
      expect(safePercentOf(200, 15)).toBe(30);
      expect(safePercentOf('10.25', 10)).toBe(1.03);
    });

    it('returns 0 for zero/non-finite divisors and scalars', () => {
      expect(safeDiv(100, 0)).toBe(0);
      expect(safeDiv(100, Number.NaN)).toBe(0);
      expect(safeMul(100, Number.NaN)).toBe(0);
      expect(safePercentOf(100, Number.POSITIVE_INFINITY)).toBe(0);
    });
  });

  describe('decimalsForCurrency', () => {
    it('returns ISO 4217 minor-unit scale', () => {
      expect(decimalsForCurrency('JPY')).toBe(0);
      expect(decimalsForCurrency('KRW')).toBe(0);
      expect(decimalsForCurrency('VND')).toBe(0);
      expect(decimalsForCurrency('BHD')).toBe(3);
      expect(decimalsForCurrency('KWD')).toBe(3);
      expect(decimalsForCurrency('USD')).toBe(2);
      expect(decimalsForCurrency('BDT')).toBe(2);
      expect(decimalsForCurrency('unknown')).toBe(2);
    });
  });

  describe('toMinorUnits guards', () => {
    it('returns 0 for non-finite input and throws on overflow', () => {
      expect(toMinorUnits(Number.NaN)).toBe(0);
      expect(toMinorUnits(Number.POSITIVE_INFINITY)).toBe(0);
      expect(() => toMinorUnits(Number.MAX_SAFE_INTEGER)).toThrow();
    });
  });

  describe('getCurrencySymbol', () => {
    it('returns correct symbol for common currencies', () => {
      expect(getCurrencySymbol('BDT')).toBe('৳');
      expect(getCurrencySymbol('USD')).toBe('$');
      expect(getCurrencySymbol('EUR')).toBe('€');
      expect(getCurrencySymbol('GBP')).toBe('£');
      expect(getCurrencySymbol('INR')).toBe('₹');
      expect(getCurrencySymbol('JPY')).toBe('¥');
      expect(getCurrencySymbol('NGN')).toBe('₦');
      expect(getCurrencySymbol('ZAR')).toBe('R');
      expect(getCurrencySymbol('AED')).toBe('AED');
      expect(getCurrencySymbol('CAD')).toBe('C$');
      expect(getCurrencySymbol('AUD')).toBe('A$');
    });
  });

  describe('formatCurrency', () => {
    it('formats amounts with 2 decimal places and symbol', () => {
      const bdt = formatCurrency(1250.5, 'BDT');
      expect(bdt).toContain('1,250.50');
      expect(bdt).toContain('৳');

      const usd = formatCurrency(1250.5, 'USD');
      expect(usd).toContain('1,250.50');
      expect(usd).toContain('$');
    });

    it('handles null, undefined, and empty string safely', () => {
      expect(formatCurrency(null, 'USD')).toBe('$0.00');
      expect(formatCurrency(undefined, 'USD')).toBe('$0.00');
      expect(formatCurrency('', 'USD', undefined, '—')).toBe('—');
    });
  });

  describe('formatNullableCurrency', () => {
    it('returns formatted currency when value exists, or fallback when null', () => {
      expect(formatNullableCurrency(null, '—', 'USD')).toBe('—');
      expect(formatNullableCurrency(100, '—', 'USD')).toContain('100.00');
    });
  });

  describe('formatCompactNumber', () => {
    it('formats South-Asian compact numbers (Lakhs, Crores, k)', () => {
      expect(formatCompactNumber(15000000, 'BDT')).toBe('৳1.50Cr');
      expect(formatCompactNumber(250000, 'BDT')).toBe('৳2.5L');
      expect(formatCompactNumber(5000, 'BDT')).toBe('৳5k');
    });

    it('formats Western compact numbers (Millions, Billions, k)', () => {
      expect(formatCompactNumber(1500000000, 'USD')).toBe('$1.50B');
      expect(formatCompactNumber(2500000, 'USD')).toBe('$2.50M');
      expect(formatCompactNumber(5000, 'USD')).toBe('$5k');
    });

    it('handles negative numbers safely', () => {
      expect(formatCompactNumber(-2500000, 'USD')).toBe('-$2.50M');
    });

    it('keeps one decimal for non-integer thousands (regression: dead ternary)', () => {
      expect(formatCompactNumber(1500, 'USD')).toBe('$1.5k');
      expect(formatCompactNumber(1499, 'USD')).toBe('$1.5k');
      expect(formatCompactNumber(1500, 'BDT')).toContain('1.5k');
    });
  });
});


