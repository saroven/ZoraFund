import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Edit2, Trash2, Calendar, CheckCircle2 } from 'lucide-react-native';
import { Card } from '../ui/Card';
import { MoneyText } from '../ui/MoneyText';
import { Progress } from '../ui/Progress';
import { useTheme } from '../../theme/useTheme';
import { typography } from '../../theme/typography';
import type { Goal } from '../../api/client';
import { formatDate } from '../../utils/dates';
import { useCurrency } from '../../hooks/useCurrency';

interface GoalCardProps {
  goal: Goal;
  onPress?: (goal: Goal) => void;
  onEdit?: (goal: Goal) => void;
  onDelete?: (goal: Goal) => void;
  currency?: string;
}

export function GoalCard({ goal, onPress, onEdit, onDelete, currency }: GoalCardProps) {
  const { colors } = useTheme();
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

  const pctTone = isComplete ? 'income' : pct >= 75 ? 'primary' : 'warning';

  const handleMainPress = () => onPress?.(goal);

  return (
    <View>
      <Card style={[styles.card, { borderColor: colors.borderSubtle }]}>
        {/* Top Header Row */}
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
            <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>
              {goal.name}
            </Text>

            <View style={styles.badgeGroup}>
              <View
                style={[
                  styles.priorityBadge,
                  { borderColor: priorityColor, backgroundColor: `${priorityColor}15` },
                ]}
              >
                <Text style={[styles.priorityText, { color: priorityColor }]}>
                  {priority.charAt(0).toUpperCase() + priority.slice(1)}
                </Text>
              </View>

              {isComplete && (
                <View
                  style={[
                    styles.statusBadgeComplete,
                    { borderColor: colors.primary, backgroundColor: `${colors.primary}15` },
                  ]}
                >
                  <CheckCircle2 size={10} color={colors.primary} style={{ marginRight: 2 }} />
                  <Text style={[styles.statusTextComplete, { color: colors.primary }]}>Done</Text>
                </View>
              )}
            </View>
          </TouchableOpacity>

          <View style={styles.actionRow}>
            {onEdit != null && (
              <TouchableOpacity
                style={[styles.actionBtn, { borderColor: colors.borderSubtle, backgroundColor: colors.surface }]}
                onPress={() => onEdit(goal)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityRole="button"
                accessibilityLabel={`Edit ${goal.name ?? 'goal'}`}
              >
                <Edit2 size={15} color={colors.textSecondary} />
              </TouchableOpacity>
            )}
            {onDelete != null && (
              <TouchableOpacity
                style={[styles.actionBtn, { borderColor: colors.borderSubtle, backgroundColor: colors.surface }]}
                onPress={() => onDelete(goal)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityRole="button"
                accessibilityLabel={`Delete ${goal.name ?? 'goal'}`}
                accessibilityHint="Asks for confirmation"
              >
                <Trash2 size={15} color={colors.danger} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Progress + figures */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={handleMainPress}
          disabled={!onPress}
          accessibilityRole="button"
          accessibilityLabel={`Goal ${goal.name ?? ''} figures`}
          accessibilityHint="Opens goal details"
        >
          <Progress
            value={current}
            max={target}
            tone={pctTone}
            height={5}
            style={styles.progressBar}
          />

          <View style={styles.footerRow}>
            <View style={styles.amountContainer}>
              <MoneyText value={current} currency={goalCurrency} variant="sm" tone="income" />
              <Text style={[styles.dividerText, { color: colors.textMuted }]}> / </Text>
              <MoneyText value={target} currency={goalCurrency} variant="sm" tone="muted" />
            </View>

            <View style={styles.footerRight}>
              {!isComplete && (
                <Text style={[styles.remainingText, { color: colors.textMuted }]} numberOfLines={1}>
                  <MoneyText value={remaining} currency={goalCurrency} variant="sm" tone="muted" /> left
                </Text>
              )}

              {goal.target_date ? (
                <View style={styles.dateTag}>
                  <Calendar size={11} color={colors.textMuted} />
                  <Text style={[styles.dateText, { color: colors.textMuted }]} numberOfLines={1}>
                    {formatDate(goal.target_date)}
                  </Text>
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
    padding: 14,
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
    ...typography.heading.sm,
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
    paddingRight: 8,
  },
  badgeGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  priorityBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
  },
  priorityText: {
    ...typography.body.xs,
    fontWeight: '600',
  },
  statusBadgeComplete: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
  },
  statusTextComplete: {
    ...typography.body.xs,
    fontWeight: '600',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 6,
    marginLeft: 4,
  },
  actionBtn: {
    width: 30,
    height: 30,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressBar: {
    marginBottom: 8,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
  },
  amountContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dividerText: {
    ...typography.body.sm,
  },
  footerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  remainingText: {
    ...typography.body.sm,
  },
  dateTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dateText: {
    ...typography.body.xs,
  },
});