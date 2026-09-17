import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';

interface HeaderTagProps {
  label: string;
  style?: ViewStyle;
  prefix?: string;
}

export function HeaderTag({ label, style, prefix }: HeaderTagProps) {
  const cleanLabel = label.replace(/^\[\s*|\s*\]$/g, '').trim().toUpperCase();

  return (
    <View style={[styles.container, style]}>
      {prefix ? <Text style={styles.prefix}>{prefix}</Text> : (
        <View style={styles.dot} />
      )}
      <Text
        style={styles.text}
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
    backgroundColor: colors.slate400,
    opacity: 0.8,
  },
  prefix: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  text: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.textSecondary,
    letterSpacing: 1.2,
    fontWeight: '700',
  },
});
