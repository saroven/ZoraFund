import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Edit2, Trash2, Calendar, CheckCircle2 } from "lucide-react-native";
import { Card } from "../ui/Card";
import { colors } from "../../theme/colors";
import { typography } from "../../theme/typography";
import type { Goal } from "../../api/client";
import { formatCurrency } from "../../utils/currency";
import { formatDate } from "../../utils/dates";
import { useCurrency } from "../../hooks/useCurrency";

interface GoalCardProps {
  goal: Goal;
  onPress?: (goal: Goal) => void;
  onEdit?: (goal: Goal) => void;
  onDelete?: (goal: Goal) => void;
  currency?: string;
}

export function GoalCard({ goal, onPress, onEdit, onDelete, currency }: GoalCardProps) {
  const { resolveCurrency } = useCurrency();
  const goalCurrency = resolveCurrency(currency || goal.currency || goal.account?.currency);
  const current = Number(goal.current_amount ?? 0);
  const target = Number(goal.target_amount ?? 1);
  const remaining = Math.max(0, target - current);
  const pct = Math.min(100, Math.round((current / target) * 100));
  const isComplete = pct >= 100;

  const priority = goal.priority ?? 'medium';
  const priorityColor =
    priority === 'high' ? colors.danger : priority === 'medium' ? colors.warning : colors.primary;

  const pctColor = isComplete ? colors.primary : pct >= 75 ? colors.primary : colors.warning;

  const handleMainPress = () => onPress?.(goal);

  return (
    <View>
      <Card style={styles.card}>
      {/* Top Header Row — main pressable and action buttons are siblings
          so no <button> nests inside another <button> on web. */}
      <View style={styles.headerRow}>
        <TouchableOpacity
          style={styles.mainPressable}
          activeOpacity={0.8}
          onPress={handleMainPress}
          disabled={!onPress}
          accessibilityRole="button"
          accessibilityLabel={`Goal ${goal.name ?? ''}, ${pct}% saved`}
          accessibilityHint="Opens goal details"
        >
          <Text style={styles.title} numberOfLines={1}>
            {goal.name}
          </Text>

          <View style={styles.badgeGroup}>
            <View style={[styles.pctBadge, { borderColor: `${pctColor}60`, backgroundColor: `${pctColor}15` }]}>
              <Text style={[styles.pctText, { color: pctColor }]}>{pct}%</Text>
            </View>

            <View style={[styles.priorityBadge, { borderColor: priorityColor }]}>
              <Text style={[styles.priorityText, { color: priorityColor }]}>
                {priority.toUpperCase()}
              </Text>
            </View>

            {isComplete && (
              <View style={styles.statusBadgeComplete}>
                <CheckCircle2 size={10} color={colors.primary} style={{ marginRight: 2 }} />
                <Text style={styles.statusTextComplete}>DONE</Text>
              </View>
            )}
          </View>
        </TouchableOpacity>

        <View style={styles.actionRow}>
          {onEdit != null && (
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() => onEdit(goal)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel={`Edit ${goal.name ?? 'goal'}`}
            >
              <Edit2 size={16} color={colors.textSecondary} />
            </TouchableOpacity>
          )}
          {onDelete != null && (
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() => onDelete(goal)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel={`Delete ${goal.name ?? 'goal'}`}
              accessibilityHint="Asks for confirmation"
            >
              <Trash2 size={16} color={colors.danger} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Progress + figures — second sibling pressable, same destination */}
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={handleMainPress}
        disabled={!onPress}
        accessibilityRole="button"
        accessibilityLabel={`Goal ${goal.name ?? ''} figures`}
        accessibilityHint="Opens goal details"
      >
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
            <Text style={{ color: colors.primary, fontWeight: '700' }}>{formatCurrency(current, goalCurrency)}</Text>
            <Text style={{ color: colors.textMuted }}> / {formatCurrency(target, goalCurrency)}</Text>
          </Text>

          <View style={styles.footerRight}>
            {!isComplete && (
              <Text style={styles.remainingText} numberOfLines={1}>
                {formatCurrency(remaining, goalCurrency)} left
              </Text>
            )}

            {goal.target_date ? (
              <View style={styles.dateTag}>
                <Calendar size={11} color={colors.textMuted} />
                <Text style={styles.dateText} numberOfLines={1}>{formatDate(goal.target_date)}</Text>
              </View>
            ) : null}
          </View>
        </View>
      </TouchableOpacity>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    borderRadius: 2,
    padding: 12,
    marginBottom: 10,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    gap: 4,
  },
  mainPressable: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    minWidth: 0,
  },
  title: {
    ...typography.heading.card,
    color: colors.textPrimary,
    flex: 1,
    paddingRight: 8,
  },
  badgeGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  pctBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 2,
    borderWidth: 1,
  },
  pctText: {
    ...typography.monoPrimary.tiny,
    fontSize: 9.5,
  },
  priorityBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 2,
    borderWidth: 1,
    backgroundColor: colors.background,
  },
  priorityText: {
    ...typography.monoPrimary.tiny,
    fontSize: 9.5,
  },
  statusBadgeComplete: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: 'rgba(16,185,129,0.12)',
  },
  statusTextComplete: {
    ...typography.monoPrimary.tiny,
    color: colors.primary,
    fontSize: 9.5,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
    marginLeft: 4,
  },
  actionBtn: {
    width: 28,
    height: 28,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressTrack: {
    height: 6,
    backgroundColor: colors.background,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    overflow: 'hidden',
    marginBottom: 8,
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
    fontSize: 11,
    flexShrink: 1,
  },
  remainingText: {
    ...typography.monoPrimary.sm,
    fontSize: 11,
    color: colors.textMuted,
  },
  dateTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3.5,
  },
  dateText: {
    ...typography.monoPrimary.tiny,
    color: colors.textMuted,
    fontSize: 10,
  },
});