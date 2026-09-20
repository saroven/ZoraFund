import type React from 'react';
import { View, ViewStyle, StyleProp, TouchableOpacity } from 'react-native';
import { useTheme } from '../../theme/useTheme';

export interface CardProps {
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
 * Institutional card container.
 * Features hairline borders, clean background separation, and zero faux-3D elevation clutter.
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
  const { colors } = useTheme();

  const dynamicStyles: ViewStyle = {
    backgroundColor:
      variant === 'inverse'
        ? colors.surfaceInverse
        : elevated
        ? colors.surfaceElevated
        : colors.surface,
    borderColor:
      variant === 'inverse'
        ? colors.borderInverse
        : elevated
        ? colors.border
        : colors.borderSubtle,
    borderWidth: 1,
    borderRadius: 6,
    overflow: 'hidden',
    padding: padding !== undefined ? padding : 16,
  };

  const styleArray = Array.isArray(style) ? style : style ? [style] : [];

  if (onPress) {
    return (
      <TouchableOpacity
        style={[dynamicStyles, ...styleArray]}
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

  return <View style={[dynamicStyles, ...styleArray]}>{children}</View>;
}
