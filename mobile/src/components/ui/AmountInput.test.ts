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

vi.mock('react', async () => {
  const actual = await vi.importActual<typeof import('react')>('react');
  return {
    ...actual,
    useState: (initial: unknown) => [initial, vi.fn()],
  };
});

import { AmountInput } from './AmountInput';
import { AMOUNT_MAX } from '../../utils/moneyValidation';

describe('AmountInput (financial sanitization and bounds)', () => {
  it('renders with default currency and placeholder', () => {
    const onChange = vi.fn();
    const elem = AmountInput({
      value: '100',
      onChangeAmount: onChange,
      currency: 'BDT',
    });
    expect(elem).toBeDefined();
    expect(elem.props).toBeDefined();
  });

  it('sanitizes input text and rejects letters and multiple decimal separators', () => {
    const onChange = vi.fn();
    const elem = AmountInput({
      value: '',
      onChangeAmount: onChange,
      currency: 'USD',
    });

    // Find TextInput child
    const inputChild = elem.props.children[1].props.children[1];
    expect(inputChild).toBeDefined();

    // Test text change with comma: converts to dot
    inputChild.props.onChangeText('12,34');
    expect(onChange).toHaveBeenLastCalledWith('12.34');

    // Test text change with letters: strips letters
    inputChild.props.onChangeText('abc150.50xyz');
    expect(onChange).toHaveBeenLastCalledWith('150.50');

    // Test multiple dots: keeps only first dot
    inputChild.props.onChangeText('10.50.75');
    expect(onChange).toHaveBeenLastCalledWith('10.5075');
  });

  it('limits decimal places to currency specification (2 decimals for USD)', () => {
    const onChange = vi.fn();
    const elem = AmountInput({
      value: '',
      onChangeAmount: onChange,
      currency: 'USD',
    });

    const inputChild = elem.props.children[1].props.children[1];
    inputChild.props.onChangeText('100.12345');
    expect(onChange).toHaveBeenLastCalledWith('100.12');
  });

  it('rejects values exceeding the institutional ceiling (AMOUNT_MAX)', () => {
    const onChange = vi.fn();
    const elem = AmountInput({
      value: '1000',
      onChangeAmount: onChange,
      currency: 'USD',
    });

    const inputChild = elem.props.children[1].props.children[1];
    inputChild.props.onChangeText(String(AMOUNT_MAX + 1000));
    // Must NOT call onChange when exceeding AMOUNT_MAX
    expect(onChange).not.toHaveBeenCalled();
  });

  it('supports contextual presets safely without exceeding AMOUNT_MAX', () => {
    const onChange = vi.fn();
    const elem = AmountInput({
      value: '500',
      onChangeAmount: onChange,
      currency: 'BDT',
      presets: [100, 500, 1000],
    });

    // Preset buttons row is child 2 in wrapper
    const presetRow = elem.props.children[2];
    expect(presetRow).toBeDefined();

    const presetButtons = presetRow.props.children;
    expect(presetButtons).toHaveLength(3);

    // Press +500 preset
    presetButtons[1].props.onPress();
    expect(onChange).toHaveBeenLastCalledWith('1000');
  });
});

