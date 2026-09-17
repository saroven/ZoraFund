import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { X, Flame, Snowflake, ShieldCheck } from 'lucide-react-native';
import { useDebtSimulation } from '../../src/api/hooks/useDebts';
import { getErrorMessage } from '../../src/utils/errorMessage';
import { Card } from '../../src/components/ui/Card';
import { MoneyText } from '../../src/components/ui/MoneyText';
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../src/theme/useTheme';
import { typography } from '../../src/theme/typography';
import { useCurrency } from '../../src/hooks/useCurrency';

interface PayoffEntry {
  id?: string;
  name?: string;
  payoff_month?: number | null;
  interest_paid?: number;
}

interface SimulationResult {
  strategy?: string;
  months?: number;
  total_interest?: number;
  total_paid?: number;
  starting_total?: number;
  debt_free_date?: string | null;
  feasible?: boolean;
  payoff_order?: PayoffEntry[];
}

const PRESET_EXTRAS = [50, 100, 250, 500];

export default function DebtSimulatorModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { currency } = useCurrency();

  const [extraPayment, setExtraPayment] = useState<number>(100);
  const [selectedStrategy, setSelectedStrategy] = useState<'avalanche' | 'snowball'>('avalanche');

  // Query baseline (extra = 0) to compute exact time and interest saved
  const { data: baselineData } = useDebtSimulation(0);
  // Query accelerated simulation with active extra payment
  const { data, isLoading, isError, error, refetch } = useDebtSimulation(extraPayment);

  const payload = data?.data ?? null;
  const snowball = (payload?.snowball ?? null) as SimulationResult | null;
  const avalanche = (payload?.avalanche ?? null) as SimulationResult | null;

  const baselineSnowball = (baselineData?.data?.snowball ?? null) as SimulationResult | null;
  const baselineAvalanche = (baselineData?.data?.avalanche ?? null) as SimulationResult | null;

  const activeResult = selectedStrategy === 'avalanche' ? avalanche : snowball;
  const baselineResult = selectedStrategy === 'avalanche' ? baselineAvalanche : baselineSnowball;

  const activeMonths = activeResult?.months ?? 0;
  const activeInterest = activeResult?.total_interest ?? 0;
  const activeStartingTotal = activeResult?.starting_total ?? 0;
  const isFeasible = activeResult?.feasible ?? true;

  const baselineMonths = baselineResult?.months ?? activeMonths;
  const baselineInterest = baselineResult?.total_interest ?? activeInterest;

  const monthsSaved = Math.max(0, baselineMonths - activeMonths);
  const interestSaved = Math.max(0, baselineInterest - activeInterest);

  const payoffOrder: PayoffEntry[] = Array.isArray(activeResult?.payoff_order)
    ? activeResult.payoff_order
    : [];

  return (
    <ModalSheet style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}
        style={{ flex: 1 }}
      >
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: colors.borderSubtle }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.headerTitle, { color: colors.textPrimary }]} numberOfLines={1}>
              Payoff Simulator
            </Text>
            <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
              Accelerate your debt freedom
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => router.back()}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            style={styles.closeBtn}
            accessibilityRole="button"
            accessibilityLabel="Close payoff simulator"
          >
            <X size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom + 24, 40) },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          {/* ── Extra Payment Controller Card ───────────────────────── */}
          <Card style={[styles.controllerCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
            <Text style={[styles.controllerLabel, { color: colors.textSecondary }]}>
              Extra Monthly Payment
            </Text>

            <View style={styles.amountDisplayRow}>
              <Text style={[styles.currencyPrefix, { color: colors.textMuted }]}>{currency}</Text>
              <Text style={[styles.amountHeroText, { color: colors.textPrimary }]}>
                {extraPayment.toLocaleString()}
              </Text>
              <Text style={[styles.perMonthText, { color: colors.textMuted }]}>/ month</Text>
            </View>

            {/* Tactile Preset Chips */}
            <View style={styles.chipsRow}>
              <TouchableOpacity
                style={[
                  styles.chip,
                  {
                    borderColor: extraPayment === 0 ? colors.primary : colors.borderSubtle,
                    backgroundColor: extraPayment === 0 ? `${colors.primary}15` : colors.surfaceElevated,
                  },
                ]}
                onPress={() => setExtraPayment(0)}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: extraPayment === 0 ? colors.primary : colors.textSecondary },
                  ]}
                >
                  $0 (Min)
                </Text>
              </TouchableOpacity>

              {PRESET_EXTRAS.map((val) => {
                const isSelected = extraPayment === val;
                return (
                  <TouchableOpacity
                    key={val}
                    style={[
                      styles.chip,
                      {
                        borderColor: isSelected ? colors.primary : colors.borderSubtle,
                        backgroundColor: isSelected ? `${colors.primary}15` : colors.surfaceElevated,
                      },
                    ]}
                    onPress={() => setExtraPayment(val)}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: isSelected ? colors.primary : colors.textPrimary },
                      ]}
                    >
                      +${val}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </Card>

          {/* ── Strategy Segment Switcher ────────────────────────────── */}
          <View style={[styles.segmentedSwitch, { backgroundColor: colors.surfaceElevated, borderColor: colors.borderSubtle }]}>
            <TouchableOpacity
              style={[
                styles.segmentTab,
                selectedStrategy === 'avalanche' && [
                  styles.segmentTabActive,
                  { backgroundColor: colors.surface },
                ],
              ]}
              onPress={() => setSelectedStrategy('avalanche')}
              activeOpacity={0.8}
            >
              <Flame
                size={14}
                color={selectedStrategy === 'avalanche' ? colors.primary : colors.textMuted}
                style={{ marginRight: 6 }}
              />
              <Text
                style={[
                  styles.segmentTabText,
                  { color: selectedStrategy === 'avalanche' ? colors.textPrimary : colors.textMuted },
                  selectedStrategy === 'avalanche' && { fontWeight: '700' },
                ]}
              >
                Avalanche (Lowest Cost)
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.segmentTab,
                selectedStrategy === 'snowball' && [
                  styles.segmentTabActive,
                  { backgroundColor: colors.surface },
                ],
              ]}
              onPress={() => setSelectedStrategy('snowball')}
              activeOpacity={0.8}
            >
              <Snowflake
                size={14}
                color={selectedStrategy === 'snowball' ? colors.primary : colors.textMuted}
                style={{ marginRight: 6 }}
              />
              <Text
                style={[
                  styles.segmentTabText,
                  { color: selectedStrategy === 'snowball' ? colors.textPrimary : colors.textMuted },
                  selectedStrategy === 'snowball' && { fontWeight: '700' },
                ]}
              >
                Snowball (Quick Wins)
              </Text>
            </TouchableOpacity>
          </View>

          {isLoading ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={[styles.loadingText, { color: colors.textMuted }]}>
                Projecting amortisation curve...
              </Text>
            </View>
          ) : isError ? (
            <Card style={[styles.errorCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
              <Text style={[styles.errorText, { color: colors.expense }]}>
                {getErrorMessage(error, 'Could not project payoff schedule.')}
              </Text>
              <TouchableOpacity
                onPress={() => refetch()}
                style={[styles.retryBtn, { borderColor: colors.borderSubtle }]}
              >
                <Text style={[styles.retryText, { color: colors.textPrimary }]}>Retry</Text>
              </TouchableOpacity>
            </Card>
          ) : !activeResult || activeStartingTotal === 0 ? (
            <Card style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
              <ShieldCheck size={28} color={colors.income} style={{ marginBottom: 8 }} />
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
                No Active Debts to Simulate
              </Text>
              <Text style={[styles.emptySub, { color: colors.textMuted }]}>
                You currently have no outstanding loan or credit balances requiring accelerated payoff.
              </Text>
            </Card>
          ) : (
            <>
              {/* ── Impact Hero Shelf ───────────────────────────────── */}
              <Card style={[styles.impactHeroCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
                <View style={styles.impactTopRow}>
                  <Text style={[styles.impactBadgeTitle, { color: colors.textSecondary }]}>
                    {selectedStrategy === 'avalanche' ? 'Avalanche Strategy' : 'Snowball Strategy'}
                  </Text>
                  <View
                    style={[
                      styles.feasibilityPill,
                      {
                        borderColor: isFeasible ? `${colors.income}40` : `${colors.expense}40`,
                        backgroundColor: isFeasible ? `${colors.income}15` : `${colors.expense}15`,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.feasibilityPillText,
                        { color: isFeasible ? colors.income : colors.expense },
                      ]}
                    >
                      {isFeasible ? 'Amortises to Zero' : 'Payment Deficit'}
                    </Text>
                  </View>
                </View>

                {/* Savings Headline */}
                {extraPayment > 0 && interestSaved > 0 ? (
                  <View style={styles.savingsHeroBox}>
                    <Text style={[styles.savingsHeroLabel, { color: colors.textMuted }]}>
                      Total Interest Saved
                    </Text>
                    <MoneyText
                      value={interestSaved}
                      currency={currency}
                      variant="hero"
                      tone="income"
                      showSign={true}
                    />
                    {monthsSaved > 0 && (
                      <Text style={[styles.monthsSavedSubtext, { color: colors.textSecondary }]}>
                        Debt-free <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>{monthsSaved} month{monthsSaved !== 1 ? 's' : ''}</Text> sooner than minimums
                      </Text>
                    )}
                  </View>
                ) : (
                  <View style={styles.savingsHeroBox}>
                    <Text style={[styles.savingsHeroLabel, { color: colors.textMuted }]}>
                      Total Interest at Current Pace
                    </Text>
                    <MoneyText
                      value={activeInterest}
                      currency={currency}
                      variant="hero"
                      tone="neutral"
                      showSign={false}
                    />
                    <Text style={[styles.monthsSavedSubtext, { color: colors.textSecondary }]}>
                      Select an extra amount above to view projected savings
                    </Text>
                  </View>
                )}

                {/* Metrics Shelf */}
                <View style={[styles.metricsRow, { borderTopColor: colors.borderSubtle }]}>
                  <View style={styles.metricItem}>
                    <Text style={[styles.metricLabel, { color: colors.textMuted }]}>Debt-Free Date</Text>
                    <Text style={[styles.metricValue, { color: colors.textPrimary }]}>
                      {activeResult.debt_free_date ?? `${activeMonths} mo`}
                    </Text>
                  </View>
                  <View style={[styles.metricDivider, { backgroundColor: colors.borderSubtle }]} />
                  <View style={styles.metricItem}>
                    <Text style={[styles.metricLabel, { color: colors.textMuted }]}>Payoff Duration</Text>
                    <Text style={[styles.metricValue, { color: colors.textPrimary }]}>
                      {activeMonths} month{activeMonths !== 1 ? 's' : ''}
                    </Text>
                  </View>
                  <View style={[styles.metricDivider, { backgroundColor: colors.borderSubtle }]} />
                  <View style={styles.metricItem}>
                    <Text style={[styles.metricLabel, { color: colors.textMuted }]}>Total Cost</Text>
                    <Text style={[styles.metricValue, { color: colors.textPrimary }]}>
                      {currency} {Math.round(activeResult.total_paid ?? (activeStartingTotal + activeInterest)).toLocaleString()}
                    </Text>
                  </View>
                </View>
              </Card>

              {/* ── Chronological Milestone Order ───────────────────── */}
              {payoffOrder.length > 0 && (
                <View style={styles.orderSection}>
                  <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
                    Payoff Milestones
                  </Text>

                  <View style={[styles.milestoneList, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
                    {payoffOrder.map((item, index) => {
                      const isLast = index === payoffOrder.length - 1;
                      return (
                        <View
                          key={item.id ?? index}
                          style={[
                            styles.milestoneRow,
                            !isLast && { borderBottomWidth: 1, borderBottomColor: colors.borderSubtle },
                          ]}
                        >
                          <View style={[styles.stepCircle, { backgroundColor: colors.surfaceElevated, borderColor: colors.borderSubtle }]}>
                            <Text style={[styles.stepNumber, { color: colors.textSecondary }]}>
                              {index + 1}
                            </Text>
                          </View>

                          <View style={{ flex: 1 }}>
                            <Text style={[styles.debtName, { color: colors.textPrimary }]} numberOfLines={1}>
                              {item.name ?? 'Liability'}
                            </Text>
                            <Text style={[styles.payoffTimeline, { color: colors.textMuted }]}>
                              {item.payoff_month != null
                                ? `Estimated payoff in month ${item.payoff_month}`
                                : 'Pending prioritization'}
                            </Text>
                          </View>

                          {item.interest_paid != null && item.interest_paid > 0 ? (
                            <View style={{ alignItems: 'flex-end' }}>
                              <Text style={[styles.interestPaidLabel, { color: colors.textMuted }]}>Interest</Text>
                              <Text style={[styles.interestPaidValue, { color: colors.textSecondary }]}>
                                {currency} {Math.round(item.interest_paid).toLocaleString()}
                              </Text>
                            </View>
                          ) : null}
                        </View>
                      );
                    })}
                  </View>
                </View>
              )}
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerTitle: {
    ...typography.heading.md,
    fontWeight: '700',
  },
  headerSubtitle: {
    ...typography.body.xs,
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    padding: 4,
  },
  scrollContent: {
    padding: 16,
    gap: 16,
  },
  controllerCard: {
    padding: 16,
    borderRadius: 8,
    gap: 12,
  },
  controllerLabel: {
    ...typography.body.xs,
    fontSize: 12,
    fontWeight: '600',
  },
  amountDisplayRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  currencyPrefix: {
    ...typography.heading.sm,
    fontSize: 20,
    fontWeight: '600',
  },
  amountHeroText: {
    ...typography.tabular.hero,
    fontSize: 34,
    fontWeight: '700',
    lineHeight: 40,
  },
  perMonthText: {
    ...typography.body.sm,
    fontSize: 13,
  },
  chipsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  chip: {
    flex: 1,
    paddingVertical: 7,
    paddingHorizontal: 6,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: {
    ...typography.tabular.sm,
    fontSize: 12,
    fontWeight: '600',
  },
  segmentedSwitch: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 8,
    borderWidth: 1,
    gap: 4,
  },
  segmentTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: 6,
  },
  segmentTabActive: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 2,
  },
  segmentTabText: {
    ...typography.body.xs,
    fontSize: 12,
  },
  loadingBox: {
    paddingVertical: 36,
    alignItems: 'center',
    gap: 10,
  },
  loadingText: {
    ...typography.body.sm,
    fontSize: 12,
  },
  errorCard: {
    padding: 20,
    borderRadius: 8,
    alignItems: 'center',
    gap: 12,
  },
  errorText: {
    ...typography.body.sm,
    fontSize: 13,
    textAlign: 'center',
  },
  retryBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 1,
  },
  retryText: {
    ...typography.body.sm,
    fontSize: 12,
    fontWeight: '600',
  },
  emptyCard: {
    padding: 24,
    borderRadius: 8,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: {
    ...typography.heading.sm,
    fontSize: 15,
    fontWeight: '600',
  },
  emptySub: {
    ...typography.body.sm,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
  impactHeroCard: {
    padding: 16,
    borderRadius: 8,
    gap: 14,
  },
  impactTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  impactBadgeTitle: {
    ...typography.body.sm,
    fontSize: 13,
    fontWeight: '600',
  },
  feasibilityPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    borderWidth: 1,
  },
  feasibilityPillText: {
    ...typography.body.xs,
    fontSize: 10,
    fontWeight: '600',
  },
  savingsHeroBox: {
    alignItems: 'center',
    paddingVertical: 6,
    gap: 4,
  },
  savingsHeroLabel: {
    ...typography.body.xs,
    fontSize: 11,
    letterSpacing: 0.5,
  },
  monthsSavedSubtext: {
    ...typography.body.sm,
    fontSize: 12,
    marginTop: 4,
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 14,
    borderTopWidth: 1,
  },
  metricItem: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
  },
  metricDivider: {
    width: 1,
    height: 30,
  },
  metricLabel: {
    ...typography.body.xs,
    fontSize: 10,
    textAlign: 'center',
  },
  metricValue: {
    ...typography.tabular.sm,
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  orderSection: {
    gap: 8,
  },
  sectionTitle: {
    ...typography.heading.sm,
    fontSize: 13,
    fontWeight: '600',
  },
  milestoneList: {
    borderRadius: 8,
    borderWidth: 1,
    overflow: 'hidden',
  },
  milestoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12,
  },
  stepCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumber: {
    ...typography.tabular.sm,
    fontSize: 11,
    fontWeight: '700',
  },
  debtName: {
    ...typography.body.sm,
    fontSize: 13,
    fontWeight: '600',
  },
  payoffTimeline: {
    ...typography.body.xs,
    fontSize: 11,
    marginTop: 2,
  },
  interestPaidLabel: {
    ...typography.body.xs,
    fontSize: 10,
  },
  interestPaidValue: {
    ...typography.tabular.sm,
    fontSize: 12,
    fontWeight: '600',
  },
});
