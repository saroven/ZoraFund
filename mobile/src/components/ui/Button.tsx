import React from 'react';
import {
  TouchableOpacity,
  Text,
  ActivityIndicator,
  StyleSheet,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
  accessibilityLabel?: string;
  accessibilityHint?: string;
}

/**
 * ZoraFund Button — sharp rectangular, mono uppercase label.
 * Mirrors the web's "Quick Entry" button and primary action buttons:
 *   `bg-slate-900 text-white font-mono font-bold uppercase tracking-wider`
 */
export function Button({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  style,
  textStyle,
  accessibilityLabel,
  accessibilityHint,
}: ButtonProps) {
  const isDisabled = disabled || loading;

  // 'outline' is an alias for 'secondary' — kept for backwards compatibility
  const resolvedVariant = variant === 'outline' ? 'secondary' : variant;

  const containerStyles: ViewStyle[] = [
    styles.base,
    styles[resolvedVariant],
    isDisabled ? styles.disabled : {},
    style || {},
  ];

  const labelStyles: TextStyle[] = [
    styles.label,
    styles[`label_${resolvedVariant}` as keyof typeof styles] as TextStyle,
    isDisabled ? styles.labelDisabled : {},
    textStyle || {},
  ];

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.75}
      style={containerStyles}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={variant === 'primary' ? colors.textPrimary : colors.primary}
        />
      ) : (
        <Text style={labelStyles}>{title.toUpperCase()}</Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    height: 46,
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    borderWidth: 1,
  },

  // ── Variants ─────────────────────────────────────────────────────
  primary: {
    backgroundColor: colors.brandPrimary,
    borderColor: colors.white,
  },
  secondary: {
    backgroundColor: colors.surfaceElevated,
    borderColor: colors.borderSubtle,
  },
  danger: {
    backgroundColor: 'transparent',
    borderColor: colors.danger,
  },
  ghost: {
    backgroundColor: 'transparent',
    borderColor: 'transparent',
  },

  // ── Labels ───────────────────────────────────────────────────────
  label: {
    ...typography.monoPrimary.label,
    letterSpacing: 1.2,
    fontWeight: '700',
  },
  label_primary: {
    color: colors.brandPrimaryText,
  },
  label_secondary: {
    color: colors.textPrimary,
  },
  label_danger: {
    color: colors.danger,
  },
  label_ghost: {
    color: colors.textSecondary,
    letterSpacing: 1.0,
  },

  // ── States ───────────────────────────────────────────────────────
  disabled: {
    opacity: 0.4,
  },
  labelDisabled: {},
});
