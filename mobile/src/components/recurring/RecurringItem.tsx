import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { RefreshCw, Trash2, Edit2 } from "lucide-react-native";
import { colors } from "../../theme/colors";
import type { Recurring } from "../../api/client";
import { formatCurrency } from "../../utils/currency";
import { formatDate } from "../../utils/dates";

interface RecurringItemProps {
  item: Recurring;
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

export function RecurringItem({ item, onEdit, onDelete }: RecurringItemProps) {
  const amount = Number(item.amount ?? 0);
  const freq = FREQ_LABELS[item.frequency ?? "monthly"] ?? item.frequency;

  return (
    <View style={styles.row}>
      <View style={styles.iconWrap}>
        <RefreshCw size={16} color={colors.secondary} />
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
      <Text style={styles.amount}>{formatCurrency(amount)}</Text>
      <View style={styles.actions}>
        {onEdit != null && (
          <TouchableOpacity onPress={() => onEdit!(item)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Edit2 size={15} color={colors.textMuted} />
          </TouchableOpacity>
        )}
        {onDelete != null && (
          <TouchableOpacity
            onPress={() => onDelete!(item)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            style={{ marginTop: 8 }}
          >
            <Trash2 size={15} color={colors.danger} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", paddingVertical: 12, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: colors.border, gap: 10 },
  iconWrap: { width: 36, height: 36, borderRadius: 18, backgroundColor: "rgba(56,189,248,0.15)", justifyContent: "center", alignItems: "center" },
  info: { flex: 1 },
  title: { fontSize: 14, fontWeight: "600", color: colors.textPrimary, marginBottom: 4 },
  meta: { flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" },
  freqBadge: { backgroundColor: colors.surfaceElevated, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  freqText: { fontSize: 10, fontWeight: "700", color: colors.textSecondary, textTransform: "uppercase", letterSpacing: 0.5 },
  nextDue: { fontSize: 11, color: colors.textMuted },
  pausedBadge: { backgroundColor: "rgba(245,158,11,0.15)", paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  pausedText: { fontSize: 10, fontWeight: "700", color: colors.warning, letterSpacing: 0.5 },
  amount: { fontSize: 15, fontWeight: "800", color: colors.textPrimary, minWidth: 70, textAlign: "right" },
  actions: { alignItems: "center", paddingLeft: 4 },
});