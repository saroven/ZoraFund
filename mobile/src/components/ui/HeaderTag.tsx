import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { useTheme } from '../../theme/useTheme';
import { typography } from '../../theme/typography';

interface HeaderTagProps {
  label: string;
  style?: ViewStyle;
  prefix?: string;
}

/**
 * Small section eyebrow label. Used sparingly — prefer plain section headers.
 * Renders in natural title casing (no forced uppercase).
 */
export function HeaderTag({ label, style, prefix }: HeaderTagProps) {
  const { colors } = useTheme();
  // Strip bracket syntax if present, but keep original casing
  const cleanLabel = label.replace(/^\[\s*|\s*\]$/g, '').trim();

  return (
    <View style={[styles.container, style]}>
      {prefix ? (
        <Text style={[styles.prefix, { color: colors.textSecondary }]}>{prefix}</Text>
      ) : (
        <View style={[styles.dot, { backgroundColor: colors.textMuted }]} />
      )}
      <Text
        style={[styles.text, { color: colors.textSecondary }]}
        accessibilityRole="header"
        accessibilityLabel={cleanLabel.toLowerCase()}
      >
        {cleanLabel}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    opacity: 0.6,
  },
  prefix: {
    ...typography.body.sm,
    fontSize: 10,
    fontWeight: '600',
  },
  text: {
    ...typography.body.sm,
    fontSize: 11,
    fontWeight: '600',
  },
});
