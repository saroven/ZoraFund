import { describe, expect, it } from 'vitest';
import {
  toMinorUnits,
  fromMinorUnits,
  safeAdd,
  safeSub,
  parseCurrencyString,
  getCurrencySymbol,
  formatCurrency,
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

  describe('getCurrencySymbol', () => {
    it('returns correct symbol for common currencies', () => {
      expect(getCurrencySymbol('BDT')).toBe('৳');
      expect(getCurrencySymbol('USD')).toBe('$');
      expect(getCurrencySymbol('EUR')).toBe('€');
      expect(getCurrencySymbol('GBP')).toBe('£');
    });
  });

  describe('formatCurrency', () => {
    it('formats amounts with 2 decimal places and symbol', () => {
      const bdt = formatCurrency(1250.5, 'BDT');
      expect(bdt).toContain('1,250.50');
      expect(bdt).toContain('BDT');

      const usd = formatCurrency(1250.5, 'USD');
      expect(usd).toContain('1,250.50');
      expect(usd).toContain('$');
    });
  });
});

