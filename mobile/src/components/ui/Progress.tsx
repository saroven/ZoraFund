import React from 'react';
import { View, Text, StyleSheet, type ViewStyle } from 'react-native';
import { useTheme } from '../../theme/useTheme';
import { typography } from '../../theme/typography';

export interface ProgressProps {
  value: number;
  max?: number;
  tone?: 'income' | 'expense' | 'warning' | 'primary' | 'auto';
  height?: number;
  showLabel?: boolean;
  label?: string;
  style?: ViewStyle;
}

/**
 * Accessible financial progress bar with hairline track and semantic fill.
 */
export function Progress({
  value,
  max = 100,
  tone = 'primary',
  height = 4,
  showLabel = false,
  label,
  style,
}: ProgressProps) {
  const { colors } = useTheme();

  const safeMax = Math.max(0.001, max);
  const safeVal = Math.max(0, Number.isFinite(value) ? value : 0);
  const ratio = Math.min(1, safeVal / safeMax);
  const percent = Math.round(ratio * 100);
  const isOver = safeVal > safeMax;

  let fillColor = colors.primary;
  if (tone === 'auto') {
    if (isOver) {
      fillColor = colors.danger;
    } else if (percent > 85) {
      fillColor = colors.warning;
    } else {
      fillColor = colors.income;
    }
  } else if (tone === 'income') {
    fillColor = colors.income;
  } else if (tone === 'expense') {
    fillColor = colors.expense;
  } else if (tone === 'warning') {
    fillColor = colors.warning;
  }

  return (
    <View
      style={[styles.container, style]}
      accessible
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: safeMax, now: safeVal }}
      accessibilityLabel={label || `${percent}% completed`}
    >
      {showLabel ? (
        <View style={styles.labelRow}>
          {label ? (
            <Text style={[styles.labelText, { color: colors.textSecondary }]}>
              {label}
            </Text>
          ) : null}
          <Text style={[styles.percentText, { color: fillColor }]}>
            {percent}%
          </Text>
        </View>
      ) : null}

      <View
        style={[
          styles.track,
          {
            height,
            // surfaceElevated is identical to the card surface it sits on in
            // light mode (#FFFFFF on #FFFFFF) — the unfilled track vanishes,
            // leaving what looks like a fill with no track. borderStrong has
            // real contrast against surface/background in both themes.
            backgroundColor: colors.borderStrong,
          },
        ]}
      >
        <View
          style={[
            styles.fill,
            {
              width: `${ratio * 100}%`,
              backgroundColor: fillColor,
            },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginVertical: 4,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  labelText: {
    ...typography.body.sm,
    fontSize: 12,
  },
  percentText: {
    ...typography.tabular.sm,
    fontSize: 11,
    fontWeight: '600',
  },
  track: {
    width: '100%',
    borderRadius: 2,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 2,
  },
});

