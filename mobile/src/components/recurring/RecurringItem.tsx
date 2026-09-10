import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { RefreshCw, Trash2, Edit2 } from "lucide-react-native";
import { colors } from "../../theme/colors";
import { typography } from "../../theme/typography";
import type { Recurring } from "../../api/client";
import { formatCurrency } from "../../utils/currency";
import { formatDate } from "../../utils/dates";

interface RecurringItemProps {
  item: Recurring;
  isLast?: boolean;
  onEdit?: (item: Recurring) => void;
  onDelete?: (item: Recurring) => void;
}

const FREQ_LABELS: Record<string, string> = {
  daily: "Daily",
  weekly: "Weekly",
  biweekly: "Bi-weekly",
  monthly: "Monthly",
  quarterly: "Quarterly",
  yearly: "Yearly",
};

export function RecurringItem({ item, isLast, onEdit, onDelete }: RecurringItemProps) {
  const amount = Number(item.amount ?? 0);
  const freq = FREQ_LABELS[item.frequency ?? "monthly"] ?? item.frequency;

  return (
    <View style={[styles.row, isLast && { borderBottomWidth: 0 }]}>
      <View style={styles.iconWrap}>
        <RefreshCw size={14} color={colors.secondary} />
      </View>
      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={1}>{(item as any).name ?? item.title}</Text>
        <View style={styles.meta}>
          <View style={styles.freqBadge}>
            <Text style={styles.freqText}>{freq}</Text>
          </View>
          {item.next_due_date != null && (
            <Text style={styles.nextDue}>Next: {formatDate(item.next_due_date)}</Text>
          )}
          {item.is_active === false && (
            <View style={styles.pausedBadge}>
              <Text style={styles.pausedText}>PAUSED</Text>
            </View>
          )}
        </View>
      </View>
      <View style={styles.rightGroup}>
        <Text style={styles.amount}>{formatCurrency(amount)}</Text>
        <View style={styles.actions}>
          {onEdit != null && (
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() => onEdit!(item)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Edit2 size={13} color={colors.textSecondary} />
            </TouchableOpacity>
          )}
          {onDelete != null && (
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() => onDelete!(item)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Trash2 size={13} color={colors.danger} />
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", paddingVertical: 10, paddingHorizontal: 12, borderBottomWidth: 1, borderBottomColor: colors.borderStrong, gap: 8 },
  iconWrap: { width: 30, height: 30, borderRadius: 2, backgroundColor: "rgba(56,189,248,0.12)", borderWidth: 1, borderColor: colors.borderStrong, justifyContent: "center", alignItems: "center" },
  info: { flex: 1, paddingRight: 4 },
  title: { ...typography.heading.card, color: colors.textPrimary, marginBottom: 2 },
  meta: { flexDirection: "row", alignItems: "center", gap: 5, flexWrap: "wrap" },
  freqBadge: { backgroundColor: colors.background, paddingHorizontal: 5, paddingVertical: 1, borderRadius: 2, borderWidth: 1, borderColor: colors.borderStrong },
  freqText: { ...typography.monoPrimary.tiny, color: colors.textSecondary },
  nextDue: { ...typography.monoPrimary.tiny, color: colors.textMuted },
  pausedBadge: { backgroundColor: "rgba(245,158,11,0.15)", paddingHorizontal: 5, paddingVertical: 1, borderRadius: 2, borderWidth: 1, borderColor: colors.warning },
  pausedText: { ...typography.monoPrimary.tiny, color: colors.warning },
  rightGroup: { flexDirection: "row", alignItems: "center", gap: 8 },
  amount: { ...typography.monoPrimary.sm, color: colors.textPrimary, textAlign: "right" },
  actions: { flexDirection: "row", alignItems: "center", gap: 4 },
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
});