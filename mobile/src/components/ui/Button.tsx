import type React from 'react';
import {
  TouchableOpacity,
  Text,
  ActivityIndicator,
  StyleSheet,
  type ViewStyle,
  type TextStyle,
} from 'react-native';
import { useTheme } from '../../theme/useTheme';
import { typography } from '../../theme/typography';

export interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  icon?: React.ReactNode;
}

/**
 * Standardized institutional action button.
 * Uses high-contrast monochrome for primary actions to preserve emerald exclusively for money.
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
  icon,
}: ButtonProps) {
  const { colors } = useTheme();
  const isDisabled = disabled || loading;
  const resolvedVariant = variant === 'outline' ? 'secondary' : variant;

  const getContainerStyle = (): ViewStyle => {
    switch (resolvedVariant) {
      case 'primary':
        return {
          backgroundColor: colors.brandPrimary,
          borderColor: colors.brandPrimary,
        };
      case 'secondary':
        return {
          backgroundColor: colors.surfaceElevated,
          borderColor: colors.borderSubtle,
        };
      case 'danger':
        return {
          backgroundColor: 'transparent',
          borderColor: colors.danger,
        };
      case 'ghost':
        return {
          backgroundColor: 'transparent',
          borderColor: 'transparent',
        };
    }
  };

  const getLabelStyle = (): TextStyle => {
    switch (resolvedVariant) {
      case 'primary':
        return { color: colors.brandPrimaryText };
      case 'secondary':
        return { color: colors.textPrimary };
      case 'danger':
        return { color: colors.danger };
      case 'ghost':
        return { color: colors.textSecondary };
    }
  };

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.75}
      style={[
        styles.base,
        getContainerStyle(),
        isDisabled && styles.disabled,
        style,
      ]}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={resolvedVariant === 'primary' ? colors.brandPrimaryText : colors.primary}
        />
      ) : (
        <>
          {icon ? icon : null}
          <Text style={[styles.label, getLabelStyle(), textStyle]}>
            {title}
          </Text>
        </>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    height: 46,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
    minHeight: 44, // Minimum accessible touch target
  },
  label: {
    fontFamily: typography.sans,
    fontSize: 13,
    fontWeight: '600',
  },
  disabled: {
    opacity: 0.45,
  },
});
