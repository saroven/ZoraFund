import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Edit2, Trash2 } from "lucide-react-native";
import { colors } from "../../theme/colors";
import type { Goal } from "../../api/client";
import { formatCurrency } from "../../utils/currency";
import { formatDate } from "../../utils/dates";

interface GoalCardProps {
  goal: Goal;
  onEdit?: (goal: Goal) => void;
  onDelete?: (goal: Goal) => void;
}

export function GoalCard({ goal, onEdit, onDelete }: GoalCardProps) {
  const current = Number(goal.current_amount ?? 0);
  const target = Number(goal.target_amount ?? 1);
  const pct = Number((goal as any).progress_percentage ?? goal.percentage_completed ?? Math.min(Math.round((current / target) * 100), 100));
  const pctStr = pct + "%";
  const isComplete = pct >= 100;

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <View style={[styles.ring, isComplete && styles.ringComplete]}>
          <Text style={[styles.ringPct, isComplete && { color: colors.primary }]}>{pctStr}</Text>
        </View>
        <View style={styles.details}>
          <Text style={styles.title} numberOfLines={1}>{(goal as any).name ?? goal.title}</Text>
          <View style={styles.amountRow}>
            <Text style={styles.current}>{formatCurrency(current)}</Text>
            <Text style={styles.separator}> / </Text>
            <Text style={styles.target}>{formatCurrency(target)}</Text>
          </View>
          {goal.target_date != null && (
            <Text style={styles.date}>Target: {formatDate(goal.target_date)}</Text>
          )}
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  width: pctStr as any,
                  backgroundColor: isComplete ? colors.primary : colors.secondary,
                },
              ]}
            />
          </View>
        </View>
        <View style={styles.actions}>
          {onEdit != null && (
            <TouchableOpacity onPress={() => onEdit!(goal)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Edit2 size={16} color={colors.textMuted} />
            </TouchableOpacity>
          )}
          {onDelete != null && (
            <TouchableOpacity
              onPress={() => onDelete!(goal)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={{ marginTop: 10 }}
            >
              <Trash2 size={16} color={colors.danger} />
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 16, marginBottom: 12 },
  row: { flexDirection: "row", alignItems: "center", gap: 14 },
  ring: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.surfaceElevated, borderWidth: 6, borderColor: colors.border, justifyContent: "center", alignItems: "center" },
  ringComplete: { borderColor: colors.primary },
  ringPct: { fontSize: 12, fontWeight: "800", color: colors.textSecondary },
  details: { flex: 1 },
  title: { fontSize: 15, fontWeight: "700", color: colors.textPrimary, marginBottom: 2 },
  amountRow: { flexDirection: "row", alignItems: "center", marginBottom: 2 },
  current: { fontSize: 14, fontWeight: "700", color: colors.primary },
  separator: { fontSize: 14, color: colors.textMuted },
  target: { fontSize: 14, color: colors.textSecondary },
  date: { fontSize: 11, color: colors.textMuted, marginBottom: 6 },
  progressTrack: { height: 4, backgroundColor: colors.border, borderRadius: 2, overflow: "hidden", marginTop: 4 },
  progressFill: { height: 4, borderRadius: 2 },
  actions: { alignItems: "center", justifyContent: "flex-start" },
});