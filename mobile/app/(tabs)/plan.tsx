import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Plus, Repeat, PieChart, TrendingDown, Target, type LucideIcon } from 'lucide-react-native';
import { useTheme } from '../../src/theme/useTheme';
import { typography } from '../../src/theme/typography';
import { BudgetsView, DebtsView, GoalsView, RecurringView } from '../../src/components/plan';

type PlanSegment = 'recurring' | 'budgets' | 'debts' | 'goals';

const SEGMENTS: { key: PlanSegment; label: string; icon: LucideIcon }[] = [
  { key: 'recurring', label: 'Recurring', icon: Repeat },
  { key: 'budgets', label: 'Budgets', icon: PieChart },
  { key: 'debts', label: 'Debts', icon: TrendingDown },
  { key: 'goals', label: 'Goals', icon: Target },
];

export default function PlanScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const params = useLocalSearchParams<{ segment?: string }>();

  const [activeSegment, setActiveSegment] = useState<PlanSegment>('recurring');

  useEffect(() => {
    if (params.segment && ['recurring', 'budgets', 'debts', 'goals'].includes(params.segment)) {
      setActiveSegment(params.segment as PlanSegment);
    }
  }, [params.segment]);

  const handleAction = () => {
    switch (activeSegment) {
      case 'recurring':
        router.push('/modal/recurring-form');
        break;
      case 'budgets':
        router.push('/modal/budget-form');
        break;
      case 'debts':
        router.push('/modal/debt-form');
        break;
      case 'goals':
        router.push('/modal/goal-form');
        break;
    }
  };

  const getActionLabel = () => {
    switch (activeSegment) {
      case 'recurring':
        return 'Rule';
      case 'budgets':
        return 'Budget';
      case 'debts':
        return 'Debt';
      case 'goals':
        return 'Goal';
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Top Header */}
      <View style={[styles.header, { paddingTop: insets.top + 14 }]}>
        <View>
          <Text style={[styles.pageTitle, { color: colors.textPrimary }]}>Financial Plan</Text>
          <Text style={[styles.pageSubtitle, { color: colors.textMuted }]}>
            Commitments, budgets, debts & goals
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.actionBtn, { backgroundColor: colors.brandPrimary }]}
          onPress={handleAction}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel={`Add ${getActionLabel()}`}
        >
          <Plus size={15} color={colors.brandPrimaryText} strokeWidth={2.5} />
          <Text style={[styles.actionBtnText, { color: colors.brandPrimaryText }]}>
            Add {getActionLabel()}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Segmented Switcher */}
      <View style={[styles.switcherContainer, { borderBottomColor: colors.borderSubtle }]}>
        <View style={[styles.switcherTrack, { backgroundColor: colors.surfaceDeep, borderColor: colors.border }]}>
          {SEGMENTS.map((seg) => {
            const Icon = seg.icon;
            const isActive = activeSegment === seg.key;
            return (
              <TouchableOpacity
                key={seg.key}
                style={[
                  styles.segmentBtn,
                  isActive && [
                    styles.segmentBtnActive,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ],
                ]}
                onPress={() => setActiveSegment(seg.key)}
                activeOpacity={0.7}
                accessibilityRole="tab"
                accessibilityState={{ selected: isActive }}
                accessibilityLabel={seg.label}
              >
                <Icon
                  size={13}
                  color={isActive ? colors.textPrimary : colors.textMuted}
                  strokeWidth={isActive ? 2.2 : 1.8}
                />
                <Text
                  style={[
                    styles.segmentText,
                    {
                      color: isActive ? colors.textPrimary : colors.textMuted,
                      fontWeight: isActive ? '600' : '500',
                    },
                  ]}
                >
                  {seg.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Domain View Area */}
      <View style={styles.contentArea}>
        {activeSegment === 'recurring' && <RecurringView hideHeader />}
        {activeSegment === 'budgets' && <BudgetsView hideHeader />}
        {activeSegment === 'debts' && <DebtsView hideHeader />}
        {activeSegment === 'goals' && <GoalsView hideHeader />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  pageTitle: {
    ...typography.heading.md,
    fontSize: 20,
    fontWeight: '700',
  },
  pageSubtitle: {
    ...typography.body.sm,
    fontSize: 12,
    marginTop: 2,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 6,
    minHeight: 38,
  },
  actionBtnText: {
    fontFamily: typography.sans,
    fontSize: 13,
    fontWeight: '600',
  },
  switcherContainer: {
    paddingHorizontal: 16,
    paddingBottom: 10,
    borderBottomWidth: 1,
  },
  switcherTrack: {
    flexDirection: 'row',
    borderRadius: 8,
    borderWidth: 1,
    padding: 3,
    gap: 3,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    gap: 5,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  segmentBtnActive: {
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
  },
  segmentText: {
    fontFamily: typography.sans,
    fontSize: 12,
  },
  contentArea: {
    flex: 1,
  },
});
