import { describe, expect, it, vi, beforeEach } from 'vitest';
import { useCurrency } from './useCurrency';

let mockUser: { id: string; name?: string; email?: string; currency?: string } | null = null;

vi.mock('../store/authStore', () => ({
  useAuthStore: (selector: (state: { user: typeof mockUser }) => unknown) =>
    selector ? selector({ user: mockUser }) : { user: mockUser },
}));

vi.mock('../api/hooks/useProfile', () => ({
  useProfile: () => ({ data: null }),
}));

describe('useCurrency hook', () => {
  beforeEach(() => {
    mockUser = null;
  });

  it('defaults to BDT when user has no currency set', () => {
    const currencyState = useCurrency();
    expect(currencyState.currency).toBe('BDT');
    expect(currencyState.symbol).toBe('৳');
    expect(currencyState.compact).toBe('south-asian');
    expect(currencyState.format(100)).toContain('100.00');
    expect(currencyState.format(100)).toContain('৳');
  });

  it('dynamically adapts to user preferred currency (e.g. USD)', () => {
    mockUser = {
      id: '123',
      name: 'Alice',
      email: 'alice@example.com',
      currency: 'USD',
    };

    const currencyState = useCurrency();
    expect(currencyState.currency).toBe('USD');
    expect(currencyState.symbol).toBe('$');
    expect(currencyState.compact).toBe('western');
    expect(currencyState.format(250)).toContain('250.00');
    expect(currencyState.format(250)).toContain('$');
    expect(currencyState.formatCompact(1500000)).toBe('$1.50M');
  });

  it('formats with an override currency when specified', () => {
    mockUser = {
      id: '123',
      currency: 'USD',
    };

    const currencyState = useCurrency();
    expect(currencyState.format(100)).toContain('$');
    const eurFormatted = currencyState.formatWith(100, 'EUR');
    expect(eurFormatted).toContain('€');
  });

  it('resolves item currency with fallback to user currency', () => {
    mockUser = {
      id: '123',
      currency: 'GBP',
    };

    const currencyState = useCurrency();
    expect(currencyState.resolveCurrency('JPY')).toBe('JPY');
    expect(currencyState.resolveCurrency(null)).toBe('GBP');
    expect(currencyState.resolveCurrency(undefined)).toBe('GBP');
  });
});
