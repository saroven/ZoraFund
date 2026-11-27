import { Text, StyleSheet, type TextStyle, type StyleProp } from 'react-native';
import { useTheme } from '../../theme/useTheme';
import { typography } from '../../theme/typography';
import { formatCurrency, parseCurrencyString, getCurrencySymbol } from '../../utils/currency';
import { useSecurityStore } from '../../store/securityStore';

export type MoneyTone = 'auto' | 'income' | 'expense' | 'transfer' | 'neutral' | 'muted';
export type MoneyVariant = 'hero' | 'xl' | 'lg' | 'md' | 'sm' | 'tiny';

export interface MoneyTextProps {
  value: number | string | null | undefined;
  currency?: string;
  variant?: MoneyVariant;
  tone?: MoneyTone;
  showSign?: boolean;
  privacy?: boolean;
  sensitive?: boolean;
  fallback?: string;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
  adjustsFontSizeToFit?: boolean;
}

/**
 * Universal financial number display component.
 *
 * Core Invariants:
 * 1. Financial Correctness: NEVER silently converts NaN, Infinity, null, or undefined to 0.00.
 *    Renders a safe placeholder ("—") and logs a warning in development.
 * 2. Always Tabular: Uses fontVariant: ['tabular-nums'] so numbers and decimals align reliably.
 * 3. Strict Semantic Color Hierarchy: Income (emerald) is strictly positive, Expense (rose) is outflow.
 * 4. Theme-Aware: Colors adapt dynamically to both Dark and Light themes with WCAG AA/AAA contrast.
 */
export function MoneyText({
  value,
  currency = 'BDT',
  variant = 'md',
  tone = 'neutral',
  showSign = false,
  privacy = false,
  sensitive = true,
  fallback = '—',
  style,
  numberOfLines = 1,
  adjustsFontSizeToFit = false,
}: MoneyTextProps) {
  const { colors } = useTheme();
  const isGlobalMasked = useSecurityStore((state) => state.isMasked);
  const shouldMask = privacy || (sensitive && isGlobalMasked);

  // Validate financial value safely
  if (value === null || value === undefined || value === '') {
    return (
      <Text
        style={[styles.tabular, getVariantStyle(variant), { color: colors.textMuted }, style]}
        numberOfLines={numberOfLines}
        adjustsFontSizeToFit={adjustsFontSizeToFit}
        minimumFontScale={0.7}
        accessibilityRole="text"
      >
        {fallback}
      </Text>
    );
  }

  const numeric = typeof value === 'number' ? value : parseCurrencyString(value);

  if (!Number.isFinite(numeric) || Number.isNaN(numeric)) {
    if (__DEV__) {
      console.warn(`[MoneyText] Received non-finite financial value: ${String(value)}`);
    }
    return (
      <Text
        style={[styles.tabular, getVariantStyle(variant), { color: colors.textMuted }, style]}
        numberOfLines={numberOfLines}
        adjustsFontSizeToFit={adjustsFontSizeToFit}
        minimumFontScale={0.7}
        accessibilityRole="text"
      >
        {fallback}
      </Text>
    );
  }

  if (shouldMask) {
    const symbol = getCurrencySymbol(currency);
    return (
      <Text
        style={[styles.tabular, getVariantStyle(variant), { color: colors.textPrimary }, style]}
        numberOfLines={numberOfLines}
        adjustsFontSizeToFit={adjustsFontSizeToFit}
        minimumFontScale={0.7}
        accessibilityRole="text"
        accessibilityLabel="Balance hidden"
      >
        {symbol} ••••••
      </Text>
    );
  }

  // Resolve sign, magnitude, and tone color
  let signPrefix = '';
  let resolvedColor = colors.textPrimary;
  const magnitude = Math.abs(numeric);

  if (tone === 'auto') {
    if (numeric > 0) {
      signPrefix = showSign ? '+' : '';
      resolvedColor = colors.income;
    } else if (numeric < 0) {
      signPrefix = '-';
      resolvedColor = colors.expense;
    } else {
      signPrefix = '';
      resolvedColor = colors.textPrimary;
    }
  } else if (tone === 'income') {
    // When tone="income", tone is authoritative for presentation
    signPrefix = showSign && magnitude > 0 ? '+' : '';
    resolvedColor = colors.income;
  } else if (tone === 'expense') {
    // When tone="expense", tone is authoritative for presentation
    // Always render with a minus sign if non-zero (never double minus)
    signPrefix = magnitude > 0 ? '-' : '';
    resolvedColor = colors.expense;
  } else if (tone === 'transfer') {
    signPrefix = '';
    resolvedColor = colors.transfer;
  } else if (tone === 'muted') {
    signPrefix = numeric < 0 ? '-' : showSign && numeric > 0 ? '+' : '';
    resolvedColor = colors.textMuted;
  } else if (tone === 'neutral') {
    signPrefix = numeric < 0 ? '-' : showSign && numeric > 0 ? '+' : '';
    resolvedColor = colors.textPrimary;
  }

  // Format magnitude so formatCurrency never produces its own minus sign that could double with signPrefix
  const formattedMagnitude = formatCurrency(magnitude, currency);
  const displayText = signPrefix ? `${signPrefix}${formattedMagnitude}` : formattedMagnitude;

  return (
    <Text
      style={[
        styles.tabular,
        getVariantStyle(variant),
        { color: resolvedColor },
        style,
      ]}
      numberOfLines={numberOfLines}
      adjustsFontSizeToFit={adjustsFontSizeToFit}
      minimumFontScale={0.7}
      accessibilityRole="text"
      accessibilityLabel={displayText}
    >
      {displayText}
    </Text>
  );
}

function getVariantStyle(variant: MoneyVariant): TextStyle {
  switch (variant) {
    case 'hero':
      return {
        fontSize: 34,
        fontWeight: '700',
        letterSpacing: -0.8,
        lineHeight: 40,
      };
    case 'xl':
      return {
        fontSize: 24,
        fontWeight: '700',
        letterSpacing: -0.4,
        lineHeight: 30,
      };
    case 'lg':
      return {
        fontSize: 20,
        fontWeight: '600',
        letterSpacing: -0.3,
        lineHeight: 26,
      };
    case 'md':
      return {
        fontSize: 15,
        fontWeight: '600',
        letterSpacing: -0.2,
        lineHeight: 20,
      };
    case 'sm':
      return {
        fontSize: 13,
        fontWeight: '500',
        letterSpacing: -0.1,
        lineHeight: 18,
      };
    case 'tiny':
      return {
        fontSize: 11,
        fontWeight: '500',
        letterSpacing: 0,
        lineHeight: 15,
      };
  }
}

const styles = StyleSheet.create({
  tabular: {
    fontVariant: ['tabular-nums'],
    fontFamily: typography.sans,
  },
});

