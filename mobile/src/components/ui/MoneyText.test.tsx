import { describe, expect, it, vi } from 'vitest';
import { darkPalette } from '../../theme/colors';

vi.mock('../../theme/useTheme', () => ({
  useTheme: () => ({
    colors: darkPalette,
    isDark: true,
    themeMode: 'dark',
    setThemeMode: vi.fn(),
  }),
}));

vi.mock('../../store/securityStore', () => ({
  useSecurityStore: (selector: (state: { isMasked: boolean }) => unknown) =>
    selector ? selector({ isMasked: false }) : { isMasked: false },
}));

vi.mock('../../store/currencyStore', () => ({
  useCurrencyStore: (selector: (state: { currency: string }) => unknown) =>
    selector ? selector({ currency: 'BDT' }) : { currency: 'BDT' },
}));

import { MoneyText } from './MoneyText';

describe('MoneyText (financial precision and non-zero fallback)', () => {
  it('renders "—" placeholder for null, undefined, or empty string (never 0.00)', () => {
    const nullElem = MoneyText({ value: null });
    expect(nullElem.props.children).toBe('—');

    const undefinedElem = MoneyText({ value: undefined });
    expect(undefinedElem.props.children).toBe('—');

    const emptyElem = MoneyText({ value: '' });
    expect(emptyElem.props.children).toBe('—');
  });

  it('renders custom fallback placeholder when provided', () => {
    const elem = MoneyText({ value: null, fallback: 'N/A' });
    expect(elem.props.children).toBe('N/A');
  });

  it('rejects NaN and Infinity without converting to 0.00', () => {
    const nanElem = MoneyText({ value: NaN });
    expect(nanElem.props.children).toBe('—');
    expect(nanElem.props.children).not.toBe('0.00');

    const infElem = MoneyText({ value: Infinity });
    expect(infElem.props.children).toBe('—');
    expect(infElem.props.children).not.toBe('0.00');

    const negInfElem = MoneyText({ value: -Infinity });
    expect(negInfElem.props.children).toBe('—');
  });

  it('enforces tabular numbers in typography styles', () => {
    const elem = MoneyText({ value: 1250.5, currency: 'USD' });
    const styles = elem.props.style;
    const tabularStyle = styles.find((s: Record<string, unknown> | undefined) => s && s.fontVariant);
    expect(tabularStyle).toBeDefined();
    expect(tabularStyle.fontVariant).toEqual(['tabular-nums']);
  });

  it('obfuscates sensitive numbers when privacy mode is active', () => {
    const elem = MoneyText({ value: 98765.43, currency: 'USD', privacy: true });
    const content = Array.isArray(elem.props.children) ? elem.props.children.join('') : elem.props.children;
    expect(content).toContain('••••••');
    expect(elem.props.accessibilityLabel).toBe('Balance hidden');
  });

  it('formats positive financial values with currency', () => {
    const elem = MoneyText({ value: 5000, currency: 'BDT' });
    expect(elem.props.children).toContain('5,000');
  });

  it('supports explicit sign prefixes when requested', () => {
    const incomeElem = MoneyText({ value: 1500, currency: 'USD', tone: 'income', showSign: true });
    expect(incomeElem.props.children).toContain('+');

    const expenseElem = MoneyText({ value: 200, currency: 'USD', tone: 'expense' });
    expect(expenseElem.props.children).toContain('-');
  });

  it('handles tone="expense" deterministically for both positive and negative numeric inputs without double negative', () => {
    // Backend stores positive absolute amount: 743.00
    const posExpense = MoneyText({ value: 743, currency: 'USD', tone: 'expense' });
    expect(posExpense.props.children).toBe('-$743.00');

    // Backend or calculation passes negative amount: -743.00
    const negExpense = MoneyText({ value: -743, currency: 'USD', tone: 'expense' });
    expect(negExpense.props.children).toBe('-$743.00');
    expect(negExpense.props.children).not.toContain('--');
  });

  it('handles tone="income" deterministically for both positive and negative numeric inputs', () => {
    const posIncome = MoneyText({ value: 6665, currency: 'USD', tone: 'income', showSign: true });
    expect(posIncome.props.children).toBe('+$6,665.00');

    const negIncome = MoneyText({ value: -6665, currency: 'USD', tone: 'income', showSign: true });
    expect(negIncome.props.children).toBe('+$6,665.00');
  });

  it('formats transfer without sign prefix', () => {
    const transferElem = MoneyText({ value: 500, currency: 'USD', tone: 'transfer' });
    expect(transferElem.props.children).toBe('$500.00');
    expect(transferElem.props.children).not.toContain('+');
    expect(transferElem.props.children).not.toContain('-');
  });

  it('formats neutral tone correctly for positive, negative, and zero values', () => {
    const zeroNeutral = MoneyText({ value: 0, currency: 'USD', tone: 'neutral' });
    expect(zeroNeutral.props.children).toBe('$0.00');

    const negNeutral = MoneyText({ value: -23691, currency: 'USD', tone: 'neutral' });
    expect(negNeutral.props.children).toBe('-$23,691.00');

    const posNeutral = MoneyText({ value: 542405, currency: 'USD', tone: 'neutral' });
    expect(posNeutral.props.children).toBe('$542,405.00');
  });

  it('never outputs "-$0.00" or "+$0.00" for zero amounts', () => {
    const zeroExpense = MoneyText({ value: 0, currency: 'USD', tone: 'expense' });
    expect(zeroExpense.props.children).toBe('$0.00');

    const zeroIncome = MoneyText({ value: 0, currency: 'USD', tone: 'income', showSign: true });
    expect(zeroIncome.props.children).toBe('$0.00');
  });

  it('uses dynamic user currency or falls back to BDT when not provided', () => {
    // When no currency is provided, falls back to BDT
    const defaultElem = MoneyText({ value: 1000 });
    expect(defaultElem.props.children).toContain('৳');
    expect(defaultElem.props.children).toContain('1,000');
  });
});
