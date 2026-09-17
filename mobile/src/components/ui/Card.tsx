import React from 'react';
import { View, ViewStyle, StyleSheet, StyleProp, TouchableOpacity } from 'react-native';
import { colors } from '../../theme/colors';

interface CardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  elevated?: boolean;
  variant?: 'default' | 'inverse';
  padding?: number;
  onPress?: () => void;
  accessibilityLabel?: string;
  accessibilityHint?: string;
}

/**
 * ZoraFund Card — neobrutalist style aligned with the web's StatCard / FinancialHero panels.
 * Sharp corners, hard border, no shadows.
 */
export function Card({
  children,
  style,
  elevated = false,
  variant = 'default',
  padding,
  onPress,
  accessibilityLabel,
  accessibilityHint,
}: CardProps) {
  const containerStyle: ViewStyle[] = [
    styles.base,
    elevated ? styles.elevated : styles.default,
    variant === 'inverse' ? styles.inverse : {},
    padding !== undefined ? { padding } : {},
  ];

  const styleArray = Array.isArray(style) ? style : style ? [style] : [];

  if (onPress) {
    return (
      <TouchableOpacity
        style={[...containerStyle, ...styleArray]}
        onPress={onPress}
        activeOpacity={0.75}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={accessibilityHint}
      >
        {children}
      </TouchableOpacity>
    );
  }

  return <View style={[...containerStyle, ...styleArray]}>{children}</View>;
}

const styles = StyleSheet.create({
  base: {
    borderRadius: 4,
    overflow: 'hidden',
  },
  default: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  elevated: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
  },
  inverse: {
    backgroundColor: colors.surfaceInverse,
    borderWidth: 1,
    borderColor: colors.textInverse,
  },
});
