import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Scale, Trash2, Edit2, AlertTriangle } from "lucide-react-native";
import { Card } from "../ui/Card";
import { colors } from "../../theme/colors";
import { typography } from "../../theme/typography";
import type { Debt } from "../../api/client";
import { formatCurrency } from "../../utils/currency";
import { useCurrency } from "../../hooks/useCurrency";

interface DebtCardProps {
  debt: Debt;
  onPress?: (debt: Debt) => void;
  onEdit?: (debt: Debt) => void;
  onDelete?: (debt: Debt) => void;
  currency?: string;
}

export function DebtCard({ debt, onPress, onEdit, onDelete, currency }: DebtCardProps) {
  const { resolveCurrency } = useCurrency();
  const debtCurrency = resolveCurrency(currency || debt.currency || debt.account?.currency);
  const balance = Number(debt.current_balance ?? 0);
  const original = Number(debt.total_amount ?? debt.original_balance ?? balance);

  const paid = original - balance;
  const progress = original > 0 ? Math.min(paid / original, 1) : 0;
  const pct = Math.round(progress * 100);
  const pctStr = `${pct}%`;
  const interestRate = Number(debt.interest_rate ?? 0);
  const isHighInterest = interestRate >= 15;

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={() => onPress?.(debt)}
      disabled={!onPress}
    >
      <Card style={[styles.card, isHighInterest && styles.cardWarning]}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Scale size={16} color={isHighInterest ? colors.warning : colors.secondary} />
          <Text style={styles.name} numberOfLines={1}>{debt.name}</Text>
          {isHighInterest && <AlertTriangle size={14} color={colors.warning} />}
        </View>
        <View style={styles.actions}>
          {onEdit != null && (
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() => onEdit!(debt)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel={`Edit ${debt.name ?? 'debt'}`}
            >
              <Edit2 size={16} color={colors.textSecondary} />
            </TouchableOpacity>
          )}
          {onDelete != null && (
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() => onDelete!(debt)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel={`Delete ${debt.name ?? 'debt'}`}
              accessibilityHint="Asks for confirmation"
            >
              <Trash2 size={16} color={colors.danger} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.stat}>
          <Text style={styles.statLabel}>BALANCE</Text>
          <Text style={[styles.statValue, { color: colors.expense }]}>{formatCurrency(balance, debtCurrency)}</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statLabel}>APR</Text>
          <Text style={[styles.statValue, isHighInterest && { color: colors.warning }]}>
            {interestRate.toFixed(1)}%
          </Text>
        </View>
        {debt.minimum_payment != null && (
          <View style={styles.stat}>
            <Text style={styles.statLabel}>MIN. PAY</Text>
            <Text style={styles.statValue}>{formatCurrency(Number(debt.minimum_payment), debtCurrency)}</Text>
          </View>
        )}
        <View style={styles.stat}>
          <Text style={styles.statLabel}>PAID OFF</Text>
          <Text style={[styles.statValue, { color: colors.primary }]}>{pctStr}</Text>
        </View>
      </View>

      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${Number(pct)}%` }]} />
      </View>

      <View style={styles.footerRow}>
        <Text style={styles.paidLabel}>
          {formatCurrency(paid, debtCurrency)} paid of {formatCurrency(original, debtCurrency)}
        </Text>
      </View>
      </Card>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 2,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    padding: 12,
    marginBottom: 10,
  },
  cardWarning: {
    borderColor: colors.warning,
    backgroundColor: 'rgba(245, 158, 11, 0.08)',
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flex: 1,
  },
  name: {
    ...typography.heading.card,
    color: colors.textPrimary,
    flex: 1,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  actionBtn: {
    width: 28,
    height: 28,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  stat: {
    alignItems: "center",
  },
  statLabel: {
    ...typography.monoPrimary.tiny,
    fontSize: 9,
    color: colors.textMuted,
    marginBottom: 2,
  },
  statValue: {
    ...typography.monoPrimary.sm,
    fontSize: 11,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  progressTrack: {
    height: 6,
    backgroundColor: colors.background,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    overflow: "hidden",
    marginBottom: 6,
  },
  progressFill: {
    height: "100%",
    backgroundColor: colors.primary,
    borderRadius: 1,
  },
  footerRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
  },
  paidLabel: {
    ...typography.monoPrimary.tiny,
    fontSize: 9.5,
    color: colors.textMuted,
  },
});