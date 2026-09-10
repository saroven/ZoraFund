import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Scale, Trash2, Edit2, AlertTriangle } from "lucide-react-native";
import { colors } from "../../theme/colors";
import type { Debt } from "../../api/client";
import { formatCurrency } from "../../utils/currency";

interface DebtCardProps {
  debt: Debt;
  onEdit?: (debt: Debt) => void;
  onDelete?: (debt: Debt) => void;
}

export function DebtCard({ debt, onEdit, onDelete }: DebtCardProps) {
  const balance = Number(debt.current_balance ?? 0);
  const original = Number((debt as any).total_amount ?? debt.original_balance ?? balance);
  const paid = original - balance;
  const progress = original > 0 ? Math.min(paid / original, 1) : 0;
  const pct = Math.round(progress * 100);
  const pctStr = pct + "%";
  const interestRate = Number(debt.interest_rate ?? 0);
  const isHighInterest = interestRate >= 15;

  return (
    <View style={[styles.card, isHighInterest && styles.cardWarning]}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Scale size={18} color={isHighInterest ? colors.warning : colors.secondary} />
          <Text style={styles.name} numberOfLines={1}>{debt.name}</Text>
          {isHighInterest && <AlertTriangle size={14} color={colors.warning} />}
        </View>
        <View style={styles.actions}>
          {onEdit != null && (
            <TouchableOpacity onPress={() => onEdit!(debt)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Edit2 size={16} color={colors.textMuted} />
            </TouchableOpacity>
          )}
          {onDelete != null && (
            <TouchableOpacity
              onPress={() => onDelete!(debt)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={{ marginLeft: 12 }}
            >
              <Trash2 size={16} color={colors.danger} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.stat}>
          <Text style={styles.statLabel}>Balance</Text>
          <Text style={[styles.statValue, { color: colors.expense }]}>{formatCurrency(balance)}</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statLabel}>Rate</Text>
          <Text style={[styles.statValue, isHighInterest && { color: colors.warning }]}>
            {interestRate.toFixed(1)}%
          </Text>
        </View>
        {debt.minimum_payment != null && (
          <View style={styles.stat}>
            <Text style={styles.statLabel}>Min. Pay</Text>
            <Text style={styles.statValue}>{formatCurrency(Number(debt.minimum_payment))}</Text>
          </View>
        )}
        <View style={styles.stat}>
          <Text style={styles.statLabel}>Paid Off</Text>
          <Text style={[styles.statValue, { color: colors.primary }]}>{pctStr}</Text>
        </View>
      </View>

      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: pctStr as any }]} />
      </View>

      <Text style={styles.paidLabel}>
        {formatCurrency(paid)} paid of {formatCurrency(original)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 16, marginBottom: 12 },
  cardWarning: { borderColor: "rgba(245, 158, 11, 0.35)", backgroundColor: "#141008" },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 8, flex: 1 },
  name: { fontSize: 15, fontWeight: "700", color: colors.textPrimary, flex: 1 },
  actions: { flexDirection: "row", alignItems: "center" },
  statsRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 10 },
  stat: { alignItems: "center" },
  statLabel: { fontSize: 11, color: colors.textMuted, marginBottom: 2 },
  statValue: { fontSize: 13, fontWeight: "700", color: colors.textPrimary },
  progressTrack: { height: 6, backgroundColor: colors.border, borderRadius: 3, overflow: "hidden", marginBottom: 4 },
  progressFill: { height: 6, backgroundColor: colors.primary, borderRadius: 3 },
  paidLabel: { fontSize: 11, color: colors.textMuted, textAlign: "right" },
});