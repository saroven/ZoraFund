import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';

interface HeaderTagProps {
  label: string;
  style?: ViewStyle;
  prefix?: string;
}

export function HeaderTag({ label, style, prefix = '//' }: HeaderTagProps) {
  // Strip any legacy brackets if accidentally passed in string
  const cleanLabel = label.replace(/^\[\s*|\s*\]$/g, '').trim().toUpperCase();

  return (
    <View style={[styles.container, style]}>
      <Text style={styles.prefix}>{prefix}</Text>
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
    gap: 5,
    marginBottom: 3,
  },
  prefix: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.primary,
    fontWeight: '700',
    opacity: 0.8,
  },
  text: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.primary,
    letterSpacing: 1.1,
    fontWeight: '700',
  },
});
