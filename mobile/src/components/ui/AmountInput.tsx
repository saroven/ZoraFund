import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  type ViewStyle,
  type TextStyle,
  Platform,
} from 'react-native';
import { useTheme } from '../../theme/useTheme';
import { typography } from '../../theme/typography';
import { getCurrencySymbol, decimalsForCurrency, parseCurrencyString } from '../../utils/currency';
import { AMOUNT_MAX } from '../../utils/moneyValidation';

export interface AmountInputProps {
  value: string;
  onChangeAmount: (value: string) => void;
  currency?: string;
  label?: string;
  error?: string | null;
  placeholder?: string;
  presets?: number[];
  autoFocus?: boolean;
  editable?: boolean;
  containerStyle?: ViewStyle;
}

/**
 * Institutional financial currency input.
 * Sanitizes and validates decimal numbers safely without layout shift or NaN propagation.
 */
export function AmountInput({
  value,
  onChangeAmount,
  currency = 'BDT',
  label,
  error,
  placeholder = '0.00',
  presets,
  autoFocus = false,
  editable = true,
  containerStyle,
}: AmountInputProps) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);

  const symbol = getCurrencySymbol(currency);
  const maxDecimals = decimalsForCurrency(currency);

  const handleTextChange = (rawText: string) => {
    // Standardize commas to dots
    let sanitized = rawText.replace(/,/g, '.');

    // Strip any characters that are not digits or a single dot
    sanitized = sanitized.replace(/[^0-9.]/g, '');

    // Allow at most one decimal point
    const parts = sanitized.split('.');
    if (parts.length > 2) {
      sanitized = `${parts[0]}.${parts.slice(1).join('')}`;
    }

    // Limit decimal places to max allowed for the currency
    if (parts.length === 2 && maxDecimals >= 0 && parts[1].length > maxDecimals) {
      sanitized = `${parts[0]}.${parts[1].slice(0, maxDecimals)}`;
    }

    // Check boundary
    const parsed = parseCurrencyString(sanitized);
    if (parsed > AMOUNT_MAX) {
      return;
    }

    onChangeAmount(sanitized);
  };

  const handlePresetPress = (preset: number) => {
    const current = parseCurrencyString(value);
    const updated = Math.min(AMOUNT_MAX, current + preset);
    onChangeAmount(String(updated));
  };

  return (
    <View style={[styles.wrapper, containerStyle]}>
      {label ? (
        <Text style={[styles.label, { color: colors.textSecondary }]}>
          {label}
        </Text>
      ) : null}

      <View
        style={[
          styles.inputContainer,
          {
            backgroundColor: colors.surface,
            borderColor: error ? colors.danger : focused ? colors.primary : colors.borderStrong,
          },
        ]}
      >
        <Text style={[styles.currencyPrefix, { color: colors.textMuted }]}>
          {symbol}
        </Text>

        <TextInput
          style={[
            styles.input,
            { color: colors.textPrimary },
            Platform.OS === 'web' && ({ outlineStyle: 'none', outlineWidth: 0 } as TextStyle),
          ]}
          value={value}
          onChangeText={handleTextChange}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          keyboardType="decimal-pad"
          selectionColor={colors.primary}
          autoFocus={autoFocus}
          editable={editable}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          accessibilityLabel={label || 'Amount'}
          accessibilityRole="text"
          accessibilityHint="Enter monetary amount"
        />
      </View>

      {/* Optional Contextual Presets */}
      {presets && presets.length > 0 ? (
        <View style={styles.presetRow}>
          {presets.map((preset) => (
            <TouchableOpacity
              key={`preset-${preset}`}
              style={[
                styles.presetChip,
                { backgroundColor: colors.surfaceElevated, borderColor: colors.borderSubtle },
              ]}
              onPress={() => handlePresetPress(preset)}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={`Add ${preset} to amount`}
            >
              <Text style={[styles.presetText, { color: colors.textSecondary }]}>
                +{symbol}{preset >= 1000 ? `${preset / 1000}k` : preset}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      ) : null}

      {error ? (
        <Text style={[styles.errorText, { color: colors.danger }]} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 16,
  },
  label: {
    ...typography.body.sm,
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 6,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 52,
    borderWidth: 1.5,
    borderRadius: 4,
    paddingHorizontal: 14,
  },
  currencyPrefix: {
    ...typography.tabular.lg,
    fontSize: 20,
    fontWeight: '600',
    marginRight: 8,
  },
  input: {
    flex: 1,
    height: '100%',
    ...typography.tabular.lg,
    fontSize: 22,
    fontWeight: '600',
    padding: 0,
  },
  presetRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  presetChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 4,
    borderWidth: 1,
  },
  presetText: {
    ...typography.tabular.sm,
    fontSize: 12,
    fontWeight: '600',
  },
  errorText: {
    ...typography.body.sm,
    fontSize: 11,
    marginTop: 4,
  },
});
