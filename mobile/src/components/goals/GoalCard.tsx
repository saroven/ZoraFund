import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Edit2, Trash2, Calendar, CheckCircle2 } from "lucide-react-native";
import { colors } from "../../theme/colors";
import { typography } from "../../theme/typography";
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
  const remaining = Math.max(0, target - current);
  const pct = Math.min(100, Math.round((current / target) * 100));
  const isComplete = pct >= 100;

  const priority = ((goal as any).priority as string) || 'medium';
  const status = ((goal as any).status as string) || 'active';

  const priorityColor =
    priority === 'high' ? colors.danger : priority === 'medium' ? colors.warning : colors.primary;

  const pctColor = isComplete ? colors.primary : pct >= 75 ? colors.primary : colors.warning;

  return (
    <View style={styles.card}>
      {/* Top Header Row */}
      <View style={styles.headerRow}>
        <Text style={styles.title} numberOfLines={1}>
          {(goal as any).name ?? goal.title ?? 'Savings Goal'}
        </Text>

        <View style={styles.badgeGroup}>
          <View style={[styles.pctBadge, { borderColor: `${pctColor}60`, backgroundColor: `${pctColor}12` }]}>
            <Text style={[styles.pctText, { color: pctColor }]}>{pct}%</Text>
          </View>

          <View style={[styles.priorityBadge, { borderColor: priorityColor }]}>
            <Text style={[styles.priorityText, { color: priorityColor }]}>
              {priority.toUpperCase()}
            </Text>
          </View>
          <View style={[styles.statusBadge, isComplete && styles.statusBadgeComplete]}>
            {isComplete && <CheckCircle2 size={9} color={colors.primary} style={{ marginRight: 2 }} />}
            <Text style={[styles.statusText, isComplete && { color: colors.primary }]}>
              {isComplete ? 'DONE' : status.toUpperCase()}
            </Text>
          </View>

          <View style={styles.actionRow}>
            {onEdit != null && (
              <TouchableOpacity style={styles.actionBtn} onPress={() => onEdit(goal)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Edit2 size={11} color={colors.textSecondary} />
              </TouchableOpacity>
            )}
            {onDelete != null && (
              <TouchableOpacity style={styles.actionBtn} onPress={() => onDelete(goal)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Trash2 size={11} color={colors.danger} />
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>

      {/* Progress Bar Track */}
      <View style={styles.progressTrack}>
        <View
          style={[
            styles.progressFill,
            {
              width: `${pct}%`,
              backgroundColor: colors.primary,
            },
          ]}
        />
      </View>

      {/* High-Density Figures Row */}
      <View style={styles.footerRow}>
        <Text style={styles.amountText} numberOfLines={1}>
          <Text style={{ color: colors.primary, fontWeight: '700' }}>{formatCurrency(current)}</Text>
          <Text style={{ color: colors.textMuted }}> / {formatCurrency(target)}</Text>
        </Text>

        <View style={styles.footerRight}>
          {!isComplete && (
            <Text style={styles.remainingText} numberOfLines={1}>
              {formatCurrency(remaining)} left
            </Text>
          )}

          {goal.target_date ? (
            <View style={styles.dateTag}>
              <Calendar size={10} color={colors.textMuted} />
              <Text style={styles.dateText} numberOfLines={1}>{formatDate(goal.target_date)}</Text>
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: 2,
    padding: 12,
    marginBottom: 8,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  title: {
    ...typography.heading.card,
    color: colors.textPrimary,
    flex: 1,
    paddingRight: 6,
  },
  badgeGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  pctBadge: {
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 2,
    borderWidth: 1,
  },
  pctText: {
    ...typography.monoPrimary.tiny,
  },
  priorityBadge: {
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 2,
    borderWidth: 1,
    backgroundColor: colors.background,
  },
  priorityText: {
    ...typography.monoPrimary.tiny,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  statusBadgeComplete: {
    borderColor: colors.primary,
  },
  statusText: {
    ...typography.monoPrimary.tiny,
    color: colors.textMuted,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 4,
    marginLeft: 2,
  },
  actionBtn: {
    width: 22,
    height: 22,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressTrack: {
    height: 5,
    backgroundColor: colors.background,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    marginBottom: 6,
  },
  progressFill: {
    height: '100%',
    borderRadius: 1,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
  },
  footerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  amountText: {
    ...typography.monoPrimary.sm,
    fontSize: 10,
    flexShrink: 1,
  },
  remainingText: {
    ...typography.monoPrimary.sm,
    fontSize: 10,
    color: colors.textMuted,
  },
  dateTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  dateText: {
    ...typography.monoPrimary.tiny,
    color: colors.textMuted,
  },
});