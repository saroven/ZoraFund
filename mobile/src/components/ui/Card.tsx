import React from 'react';
import { View, ViewStyle, StyleSheet, StyleProp, TouchableOpacity } from 'react-native';
import { colors } from '../../theme/colors';

interface CardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /** elevated: adds a stronger border — matches web's border-2 border-slate-900 cards */
  elevated?: boolean;
  /** variant: 'default' (dark surface) | 'inverse' (light bg, hard border) */
  variant?: 'default' | 'inverse';
  /** padding inside the card */
  padding?: number;
  /** optional touch handler for interactive cards */
  onPress?: () => void;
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
      >
        {children}
      </TouchableOpacity>
    );
  }

  return <View style={[...containerStyle, ...styleArray]}>{children}</View>;
}

const styles = StyleSheet.create({
  base: {
    // Sharp corners — neobrutalist, matching the web's zero-radius cards
    borderRadius: 2,
    overflow: 'hidden',
  },
  default: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
  },
  elevated: {
    backgroundColor: colors.surface,
    // Heavier border matching web's border-2 border-slate-900
    borderWidth: 2,
    borderColor: colors.borderHard,
  },
  inverse: {
    backgroundColor: colors.surfaceInverse,
    borderWidth: 2,
    borderColor: colors.textInverse,
  },
});
