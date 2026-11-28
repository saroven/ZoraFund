import { useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  Platform,
  RefreshControl,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Target } from 'lucide-react-native';
import { useGoals } from '../../api/hooks/useGoals';
import { LoanRow } from './LoanRow';
import { MoneyText } from '../ui/MoneyText';
import { ErrorState, EmptyState } from '../ui/QueryState';
import { Skeleton } from '../ui/Skeleton';
import { useTheme } from '../../theme/useTheme';
import { useTranslation } from '../../store/languageStore';
import { typography } from '../../theme/typography';
import { TAB_SCROLL_PADDING_BOTTOM } from '../../theme/layout';
import { useCurrency } from '../../hooks/useCurrency';
import { getErrorMessage } from '../../utils/errorMessage';
import type { Goal } from '../../api/client';

export function GoalsView() {
  const router = useRouter();
  const { colors } = useTheme();
  const { t } = useTranslation();
  const { currency } = useCurrency();
  const { data: goals = [], isLoading, isError, error, refetch, isRefetching } = useGoals();

  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch])
  );

  const totalTarget = goals.reduce((s, g) => s + Number(g.target_amount ?? 0), 0);
  const totalSaved = goals.reduce((s, g) => s + Number(g.current_amount ?? 0), 0);
  const overallPct = totalTarget > 0 ? Math.min(100, Math.round((totalSaved / totalTarget) * 100)) : 0;

  const handlePress = (goal: Goal) => {
    router.push({ pathname: '/modal/goal-detail', params: { id: goal.id } });
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>

      {isLoading && goals.length === 0 ? (
        <View style={styles.content}>
          <Skeleton.Card height={100} style={{ marginBottom: 12 }} />
          <Skeleton.Row />
          <Skeleton.Row />
          <Skeleton.Row />
        </View>
      ) : isError && goals.length === 0 ? (
        <ErrorState
          message={getErrorMessage(error, 'Could not load your goals.')}
          onRetry={() => refetch()}
        />
      ) : (
        <FlatList
          data={goals}
          keyExtractor={(goal) => goal.id ?? `goal-${goal.name}`}
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={refetch}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          ListHeaderComponent={
            goals && goals.length > 0 ? (
              <View
                style={[
                  styles.summaryShelf,
                  { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
                ]}
              >
                <View style={styles.summaryItem}>
                  <Text style={[styles.summaryLabel, { color: colors.textMuted }]}>{t('plan.currentSaved')}</Text>
                  <MoneyText value={totalSaved} currency={currency} variant="sm" tone="income" />
                </View>
                <View style={[styles.summaryDivider, { backgroundColor: colors.borderSubtle }]} />
                <View style={styles.summaryItem}>
                  <Text style={[styles.summaryLabel, { color: colors.textMuted }]}>{t('plan.targetPool')}</Text>
                  <MoneyText value={totalTarget} currency={currency} variant="sm" tone="neutral" />
                </View>
                <View style={[styles.summaryDivider, { backgroundColor: colors.borderSubtle }]} />
                <View style={styles.summaryItem}>
                  <Text style={[styles.summaryLabel, { color: colors.textMuted }]}>{t('plan.saved')}</Text>
                  <Text style={[styles.summaryValue, { color: colors.primary }]}>{overallPct}%</Text>
                </View>
              </View>
            ) : null
          }
          renderItem={({ item: goal, index }) => {
            const saved = Number(goal.current_amount ?? 0);
            const target = Number(goal.target_amount ?? 1);
            const pct = Math.min(100, Math.round((saved / Math.max(target, 1)) * 100));
            const isCompleted = pct >= 100 || goal.status === 'completed';
            const isFirst = index === 0;
            const isLast = index === goals.length - 1;
            const subtitle = [
              goal.target_date ? goal.target_date.split('T')[0] : null,
              goal.priority ? `${goal.priority}` : null,
            ]
              .filter(Boolean)
              .join(' · ') || `${pct}%`;

            return (
              <View
                style={[
                  styles.rowWrapper,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.borderSubtle,
                    borderTopLeftRadius: isFirst ? 6 : 0,
                    borderTopRightRadius: isFirst ? 6 : 0,
                    borderBottomLeftRadius: isLast ? 6 : 0,
                    borderBottomRightRadius: isLast ? 6 : 0,
                    borderTopWidth: isFirst ? 1 : 0,
                    borderBottomWidth: isLast ? 1 : 0,
                    borderLeftWidth: 1,
                    borderRightWidth: 1,
                  },
                ]}
              >
                <LoanRow
                  title={goal.name ?? 'Goal'}
                  subtitle={subtitle}
                  amount={saved}
                  currency={currency}
                  tone="income"
                  icon={Target}
                  iconBg={colors.incomeMuted}
                  iconColor={isCompleted ? colors.income : colors.primary}
                  progress={saved}
                  progressMax={Math.max(target, 1)}
                  progressTone="income"
                  statusText={`${pct}%`}
                  statusColor={isCompleted ? colors.income : colors.primary}
                  isLast={isLast}
                  onPress={() => handlePress(goal)}
                />
              </View>
            );
          }}
          ListEmptyComponent={
            <EmptyState
              title="No Savings Goals"
              message="Set up dedicated targets for emergency funds, big purchases, or long-term financial milestones."
              actionText="Create First Goal"
              onAction={() => router.push('/modal/goal-form')}
            />
          }
          removeClippedSubviews={Platform.OS !== 'web'}
          initialNumToRender={12}
          maxToRenderPerBatch={15}
          windowSize={7}
        />
      )}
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
    alignItems: 'flex-end',
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  headerRule: {
    height: 1,
  },
  headerLeft: {
    flex: 1,
  },
  headerSubtitle: {
    ...typography.body.sm,
    fontSize: 12,
    marginBottom: 2,
  },
  title: {
    ...typography.display.lg,
    fontSize: 22,
    fontWeight: '700',
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 6,
  },
  addBtnText: {
    ...typography.body.sm,
    fontWeight: '600',
    fontSize: 12,
  },
  content: {
    padding: 16,
    paddingBottom: TAB_SCROLL_PADDING_BOTTOM,
  },
  summaryShelf: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 6,
    paddingVertical: 11,
    paddingHorizontal: 8,
    marginBottom: 12,
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  summaryLabel: {
    ...typography.body.xs,
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  summaryValue: {
    ...typography.tabular.sm,
    fontSize: 14,
    fontWeight: '700',
  },
  summaryDivider: {
    width: 1,
    height: 26,
  },
  rowWrapper: {
    overflow: 'hidden',
  },
  summaryCard: {
    padding: 14,
    marginBottom: 12,
  },
  summaryTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  summaryTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  summaryTitle: {
    ...typography.heading.sm,
    fontSize: 13,
  },
  summaryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
  },
  summaryBadgeText: {
    ...typography.body.xs,
    fontWeight: '600',
  },
  poolProgress: {
    marginBottom: 12,
  },
  summaryMetricsGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 2,
  },
  metricCol: {
    flex: 1,
    alignItems: 'center',
  },
  metricDivider: {
    width: 1,
    height: 24,
  },
  metricLabel: {
    ...typography.body.xs,
    fontSize: 11,
    marginBottom: 2,
  },
  metricValue: {
    ...typography.tabular.sm,
    fontWeight: '600',
  },
});