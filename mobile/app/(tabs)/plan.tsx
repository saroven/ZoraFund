import { useState, useEffect, useMemo, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import {
  Plus,
  Repeat,
  PieChart,
  Handshake,
  Target,
  type LucideIcon,
} from 'lucide-react-native';
import { useTheme } from '../../src/theme/useTheme';
import { typography } from '../../src/theme/typography';
import { BudgetsView, GoalsView, RecurringView, LoansHubView, type LoansSubTab } from '../../src/components/plan';
import { useBudgets } from '../../src/api/hooks/useBudgets';
import { useDebts } from '../../src/api/hooks/useDebts';
import { MoneyText } from '../../src/components/ui/MoneyText';
import { Progress } from '../../src/components/ui/Progress';
import { useCurrency } from '../../src/hooks/useCurrency';
import type { ThemeColors } from '../../src/theme/colors';

type PlanSegment = 'recurring' | 'budgets' | 'loans' | 'goals';
type PlanCategory = 'cash' | 'wealth';

interface SegmentDef {
  key: PlanSegment;
  label: string;
  icon: LucideIcon;
  tint: (colors: ThemeColors) => string;
}

const SEGMENTS: Record<PlanSegment, SegmentDef> = {
  recurring: { key: 'recurring', label: 'Bills & Auto-Pay', icon: Repeat, tint: (c) => c.primary },
  budgets: { key: 'budgets', label: 'Budgets', icon: PieChart, tint: (c) => c.primary },
  loans: { key: 'loans', label: 'Loans & People', icon: Handshake, tint: (c) => c.primary },
  goals: { key: 'goals', label: 'Goals', icon: Target, tint: (c) => c.primary },
};

const CATEGORIES: { key: PlanCategory; label: string; segments: PlanSegment[] }[] = [
  { key: 'cash', label: 'Cash Flow', segments: ['recurring', 'budgets'] },
  { key: 'wealth', label: 'Loans & Goals', segments: ['loans', 'goals'] },
];

function categoryFor(segment: PlanSegment): PlanCategory {
  return CATEGORIES.find((c) => c.segments.includes(segment))?.key ?? 'cash';
}

export default function PlanScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { currency } = useCurrency();
  const params = useLocalSearchParams<{ segment?: string }>();

  const [activeSegment, setActiveSegment] = useState<PlanSegment>('recurring');
  const [loansSubTab, setLoansSubTab] = useState<LoansSubTab>('debts');
  const activeCategory = categoryFor(activeSegment);

  useEffect(() => {
    if (!params.segment) return;
    if (params.segment === 'debts' || params.segment === 'lendings' || params.segment === 'contacts') {
      setActiveSegment('loans');
      setLoansSubTab(params.segment);
    } else if (params.segment in SEGMENTS) {
      setActiveSegment(params.segment as PlanSegment);
    }
  }, [params.segment]);

  // Pinned quick-access cards stay one tap away regardless of category —
  // Budgets and Debts are the two things people check most often.
  const now = new Date();
  const { data: budgetOverview, refetch: refetchBudgets } = useBudgets(now.getMonth() + 1, now.getFullYear());
  const { data: debts = [], refetch: refetchDebts } = useDebts();

  useFocusEffect(
    useCallback(() => {
      refetchBudgets();
      refetchDebts();
    }, [refetchBudgets, refetchDebts])
  );

  const budgetCategories = budgetOverview?.categories ?? [];
  const budgetSpent = useMemo(
    () => budgetCategories.reduce((sum, b) => sum + Number(b.spent_amount ?? 0), 0),
    [budgetCategories]
  );
  const budgetLimit = useMemo(
    () => budgetCategories.reduce((sum, b) => sum + Number(b.budget_amount ?? 0), 0),
    [budgetCategories]
  );
  const totalDebt = useMemo(
    () => debts.reduce((sum, d) => sum + Number(d.current_balance ?? 0), 0),
    [debts]
  );

  const handleAction = () => {
    switch (activeSegment) {
      case 'recurring':
        router.push('/modal/recurring-form');
        break;
      case 'budgets':
        router.push('/modal/budget-form');
        break;
      case 'loans':
        if (loansSubTab === 'lendings') router.push('/modal/lending-form');
        else if (loansSubTab === 'contacts') router.push('/modal/contact-form');
        else router.push('/modal/debt-form');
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
      case 'loans':
        if (loansSubTab === 'lendings') return 'Lend Money';
        if (loansSubTab === 'contacts') return 'Person';
        return 'Loan';
      case 'goals':
        return 'Goal';
    }
  };

  const currentSegments = CATEGORIES.find((c) => c.key === activeCategory)!.segments;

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

      {/* Pinned quick access */}
      <View style={styles.pinnedRow}>
        <TouchableOpacity
          style={[styles.pinnedCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}
          onPress={() => setActiveSegment('budgets')}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Jump to Budgets"
        >
          <Text style={[styles.pinnedLabel, { color: colors.textMuted }]}>Budgets</Text>
          <View style={styles.pinnedAmountRow}>
            <MoneyText value={budgetSpent} currency={currency} variant="sm" tone="neutral" />
            {budgetLimit > 0 && (
              <Text style={[styles.pinnedSuffix, { color: colors.textMuted }]}>
                {' '}/ <MoneyText value={budgetLimit} currency={currency} variant="tiny" tone="muted" />
              </Text>
            )}
          </View>
          {budgetLimit > 0 && (
            <Progress value={budgetSpent} max={budgetLimit} tone="auto" height={4} style={{ marginTop: 8 }} />
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.pinnedCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}
          onPress={() => {
            setActiveSegment('loans');
            setLoansSubTab('debts');
          }}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Jump to Loans"
        >
          <Text style={[styles.pinnedLabel, { color: colors.textMuted }]}>Money I Owe</Text>
          <MoneyText value={totalDebt} currency={currency} variant="sm" tone={totalDebt > 0 ? 'expense' : 'neutral'} />
          <Text style={[styles.pinnedSubtext, { color: colors.textMuted }]}>
            {debts.length} account{debts.length === 1 ? '' : 's'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Category switcher — stays at 2 items no matter how many planning
          features ship later; each grows its segment list instead. */}
      <Text style={[styles.categoryHeading, { color: colors.textMuted }]}>Browse by category</Text>
      <View style={styles.categoryRow}>
        {CATEGORIES.map((cat) => {
          const isActive = activeCategory === cat.key;
          return (
            <TouchableOpacity
              key={cat.key}
              style={[
                styles.categoryPill,
                {
                  borderColor: isActive ? colors.primary : colors.borderSubtle,
                  backgroundColor: isActive ? colors.incomeMuted : colors.surface,
                },
              ]}
              onPress={() => setActiveSegment(cat.segments[0])}
              activeOpacity={0.8}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={cat.label}
            >
              <Text
                style={[
                  styles.categoryPillText,
                  { color: isActive ? colors.primary : colors.textSecondary },
                ]}
              >
                {cat.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Feature picker within the selected category — compact, so it never
          crowds regardless of how many segments a category ends up holding. */}
      <View style={[styles.switcherContainer, { borderBottomColor: colors.borderSubtle }]}>
        <View style={[styles.switcherTrack, { backgroundColor: colors.surfaceDeep, borderColor: colors.border }]}>
          {currentSegments.map((key) => {
            const seg = SEGMENTS[key];
            const Icon = seg.icon;
            const isActive = activeSegment === key;
            return (
              <TouchableOpacity
                key={key}
                style={[
                  styles.segmentBtn,
                  isActive && [
                    styles.segmentBtnActive,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ],
                ]}
                onPress={() => setActiveSegment(key)}
                activeOpacity={0.7}
                accessibilityRole="tab"
                accessibilityState={{ selected: isActive }}
                accessibilityLabel={seg.label}
              >
                <Icon
                  size={13}
                  color={isActive ? seg.tint(colors) : colors.textMuted}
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
        {activeSegment === 'loans' && (
          <LoansHubView activeSubTab={loansSubTab} onChangeSubTab={setLoansSubTab} />
        )}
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
  pinnedRow: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  pinnedCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  pinnedLabel: {
    ...typography.body.xs,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  pinnedAmountRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  pinnedSuffix: {
    ...typography.body.xs,
    fontSize: 11,
  },
  pinnedSubtext: {
    ...typography.body.xs,
    fontSize: 11,
    marginTop: 2,
  },
  categoryHeading: {
    ...typography.body.xs,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  categoryRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    marginBottom: 14,
  },
  categoryPill: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  categoryPillText: {
    ...typography.body.sm,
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
