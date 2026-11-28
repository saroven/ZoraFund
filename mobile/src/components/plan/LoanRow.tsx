import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { useTheme } from '../../theme/useTheme';
import { typography } from '../../theme/typography';
import { MoneyText, type MoneyTone } from '../ui/MoneyText';
import { Progress } from '../ui/Progress';

export interface LoanRowProps {
  title: string;
  subtitle: string;
  amount: number;
  currency: string;
  tone: MoneyTone;
  icon: LucideIcon;
  iconBg: string;
  iconColor: string;
  progress: number;
  progressMax: number;
  progressTone?: 'income' | 'expense' | 'auto';
  statusText: string;
  statusColor: string;
  isLast?: boolean;
  accessibilityLabel?: string;
  onPress: () => void;
}

/**
 * Compact ledger-style row matching TransactionRow.tsx for Borrowed and Lent lists.
 */
export function LoanRowBase({
  title,
  subtitle,
  amount,
  currency,
  tone,
  icon: Icon,
  iconBg,
  iconColor,
  progress,
  progressMax,
  progressTone = 'income',
  statusText,
  statusColor,
  isLast = false,
  accessibilityLabel,
  onPress,
}: LoanRowProps) {
  const { colors } = useTheme();

  return (
    <TouchableOpacity
      style={[
        styles.container,
        { borderBottomColor: colors.borderSubtle },
        isLast && { borderBottomWidth: 0 },
      ]}
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || `${title}, ${statusText}`}
    >
      <View style={[styles.iconCircle, { backgroundColor: iconBg }]} accessible={false}>
        <Icon size={15} color={iconColor} strokeWidth={2.2} />
      </View>

      <View style={styles.detailsCol}>
        <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>
          {title}
        </Text>
        <Text style={[styles.meta, { color: colors.textMuted }]} numberOfLines={1}>
          {subtitle}
        </Text>
        <Progress
          value={progress}
          max={Math.max(progressMax, 1)}
          tone={progressTone}
          height={3}
          style={styles.progress}
        />
      </View>

      <View style={styles.amountCol}>
        <MoneyText value={amount} currency={currency} variant="sm" tone={tone} />
        <Text style={[styles.statusText, { color: statusColor }]} numberOfLines={1}>
          {statusText}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

export const LoanRow = React.memo(LoanRowBase);

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    gap: 12,
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailsCol: {
    flex: 1,
    gap: 2,
  },
  title: {
    ...typography.body.md,
    fontSize: 14,
    fontWeight: '600',
  },
  meta: {
    ...typography.body.xs,
    fontSize: 11,
  },
  progress: {
    marginTop: 4,
  },
  amountCol: {
    alignItems: 'flex-end',
    gap: 2,
  },
  statusText: {
    ...typography.body.xs,
    fontSize: 11,
    fontWeight: '600',
  },
});
