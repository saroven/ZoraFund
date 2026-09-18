import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useNetworkStore } from '../../src/store/networkStore';
import { OfflineEditNotice } from '../../src/components/common/OfflineEditNotice';
import {
  X,
  Calendar,
  Landmark,
  Clock,
  AlertCircle,
  Tag,
  Repeat,
  ArrowDownLeft,
  ArrowUpRight,
  Edit2,
  Trash2,
} from 'lucide-react-native';
import {
  useRecurringHistory,
  useSettleRecurring,
  useDeleteRecurring,
  useToggleRecurring,
} from '../../src/api/hooks/useRecurring';
import { Card } from '../../src/components/ui/Card';
import { Button } from '../../src/components/ui/Button';
import { MoneyText } from '../../src/components/ui/MoneyText';
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../src/theme/useTheme';
import { typography } from '../../src/theme/typography';
import { useCurrency } from '../../src/hooks/useCurrency';
import { formatDate } from '../../src/utils/dates';
import { useToastStore } from '../../src/store/toastStore';
import { getErrorMessage } from '../../src/utils/errorMessage';
import type { SettlementTransaction } from '../../src/api/client';

export default function SettlementHistoryModal() {
  const router = useRouter();
  const isOffline = useNetworkStore((state) => !state.isConnected);
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { currency } = useCurrency();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const recurringId = id || null;

  const { data, isLoading, isError, error, refetch } = useRecurringHistory(recurringId);
  const settleMutation = useSettleRecurring();
  const deleteMutation = useDeleteRecurring();
  const toggleMutation = useToggleRecurring();

  const schedule = data?.schedule;
  const transactions = data?.transactions || [];

  const type = (schedule?.type as string) || 'expense';
  const isIncome = type === 'income' || type === 'credit';
  const isExpense = type === 'expense' || type === 'debit';
  const tone = isIncome ? 'income' : isExpense ? 'expense' : 'transfer';
  const amountColor = colors[tone];
  const itemCurrency = currency;

  const handleSettleNow = () => {
    if (!recurringId) return;
    useToastStore.getState().showConfirm({
      title: 'Settle Schedule',
      message: `Record settlement for "${schedule?.name || 'this schedule'}"?`,
      confirmText: 'Settle Now',
      isDestructive: false,
      onConfirm: () => {
        const accountId = schedule?.account_id || schedule?.account?.id || undefined;
        const toAccountId =
          schedule?.to_account_id || schedule?.to_account?.id || undefined;
        return settleMutation.mutate(
          {
            id: recurringId,
            payload: {
              record_transaction: true,
              ...(accountId ? { account_id: accountId } : {}),
              ...(toAccountId ? { to_account_id: toAccountId } : {}),
            },
          },
          {
            onSuccess: () => {
              useToastStore.getState().showToast({
                type: 'success',
                title: 'Settlement Recorded',
                message: 'Settlement recorded successfully.',
              });
              refetch();
            },
            onError: (e: unknown) => {
              useToastStore.getState().showToast({
                type: 'error',
                title: 'Settlement Failed',
                message: getErrorMessage(e, 'Failed to settle item.'),
              });
            },
          }
        );
      },
    });
  };

  const handleToggleStatus = () => {
    if (!recurringId || !schedule) return;
    const isCurrentlyActive = schedule.status === 'active';
    const actionLabel = isCurrentlyActive ? 'Pause Schedule' : 'Resume Schedule';
    useToastStore.getState().showConfirm({
      title: `${actionLabel}?`,
      message: `Are you sure you want to ${isCurrentlyActive ? 'pause' : 'resume'} "${schedule.name}"?`,
      confirmText: isCurrentlyActive ? 'Pause' : 'Resume',
      isDestructive: false,
      tone: isCurrentlyActive ? 'warning' : undefined,
      onConfirm: () => {
        toggleMutation.mutate(recurringId, {
          onSuccess: () => {
            useToastStore.getState().showToast({
              type: 'success',
              title: 'Schedule Updated',
              message: `Schedule ${isCurrentlyActive ? 'paused' : 'resumed'}.`,
            });
            refetch();
          },
          onError: (e: unknown) => {
            useToastStore.getState().showToast({
              type: 'error',
              title: 'Update Failed',
              message: getErrorMessage(e, 'Failed to update schedule status.'),
            });
          },
        });
      },
    });
  };

  const handleEdit = () => {
    if (!recurringId) return;
    router.replace({ pathname: '/modal/recurring-form', params: { id: recurringId } });
  };

  const handleDelete = () => {
    if (!recurringId) return;
    useToastStore.getState().showConfirm({
      title: 'Delete Recurring Schedule',
      message: `Remove schedule "${schedule?.name || 'this rule'}"? Future automatic transactions will stop.`,
      confirmText: 'Delete',
      isDestructive: true,
      onConfirm: () => {
        deleteMutation.mutate(recurringId, {
          onSuccess: () => {
            useToastStore.getState().showToast({
              type: 'success',
              title: 'Schedule Deleted',
              message: `Schedule "${schedule?.name || 'Rule'}" was removed.`,
            });
            router.back();
          },
          onError: (e: unknown) => {
            useToastStore.getState().showToast({
              type: 'error',
              title: 'Delete Failed',
              message: getErrorMessage(e, 'Failed to delete recurring rule.'),
            });
          },
        });
      },
    });
  };

  if (isLoading && !schedule) {
    return (
      <ModalSheet style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </ModalSheet>
    );
  }

  return (
    <ModalSheet style={[styles.container, { backgroundColor: colors.background }]}>
      {/* ── Header ────────────────────────────────────────────────────── */}
      <View style={[styles.header, { borderBottomColor: colors.borderSubtle }]}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]} numberOfLines={1}>
            Recurring Schedule
          </Text>
        </View>
        <View style={styles.headerActions}>
          {schedule && (
            <TouchableOpacity
              onPress={handleEdit}
              style={[
                styles.editBtn,
                { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
              ]}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Edit schedule"
            >
              <Edit2 size={13} color={colors.textPrimary} />
              <Text style={[styles.editBtnText, { color: colors.textPrimary }]}>Edit</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            onPress={() => router.back()}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            style={styles.closeBtn}
            accessibilityRole="button"
            accessibilityLabel="Close modal"
          >
            <X size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom + 24, 36) },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        {isError ? (
          <Card style={[styles.errorCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
            <AlertCircle size={20} color={colors.danger} />
            <Text style={[styles.errorText, { color: colors.danger }]}>
              {getErrorMessage(error, 'Failed to load schedule details')}
            </Text>
            <Button title="Retry" onPress={() => refetch()} variant="secondary" />
          </Card>
        ) : (
          <>
            {/* ── Amount & Status Hero Card ───────────────────────────── */}
            {schedule && (
              <View style={styles.heroSection}>
                <View
                  style={[
                    styles.typeIconBox,
                    { backgroundColor: `${amountColor}15`, borderColor: `${amountColor}30` },
                  ]}
                >
                  {isIncome ? (
                    <ArrowDownLeft size={24} color={colors.income} />
                  ) : isExpense ? (
                    <ArrowUpRight size={24} color={colors.expense} />
                  ) : (
                    <Repeat size={24} color={colors.transfer} />
                  )}
                </View>

                <MoneyText
                  value={schedule.amount}
                  currency={itemCurrency}
                  variant="hero"
                  tone={tone}
                  showSign={tone !== 'transfer'}
                />

                <Text style={[styles.descriptionText, { color: colors.textPrimary }]}>
                  {schedule.name}
                </Text>

                <View style={styles.badgeRow}>
                  <View
                    style={[
                      styles.typeBadge,
                      { backgroundColor: `${amountColor}15`, borderColor: `${amountColor}30` },
                    ]}
                  >
                    <Text style={[styles.typeBadgeText, { color: amountColor }]}>
                      {isIncome ? 'Income' : isExpense ? 'Expense' : 'Transfer'}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.statusBadge,
                      schedule.status === 'active'
                        ? { borderColor: `${colors.income}40`, backgroundColor: `${colors.income}15` }
                        : { borderColor: colors.borderSubtle, backgroundColor: colors.surfaceElevated },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusBadgeText,
                        { color: schedule.status === 'active' ? colors.income : colors.textMuted },
                      ]}
                    >
                      {schedule.status === 'active' ? 'Active' : 'Paused'}
                    </Text>
                  </View>
                </View>
              </View>
            )}

            {/* ── Primary Action Section ──────────────────────────────── */}
            {schedule && (
              <View style={styles.actionsCard}>
                <OfflineEditNotice message="Settling or pausing this schedule needs a connection." />

                {schedule.status === 'active' && (
                  <Button
                    title={
                      settleMutation.isPending
                        ? 'Settling...'
                        : isOffline
                        ? 'Needs a Connection'
                        : 'Settle Schedule Now'
                    }
                    onPress={handleSettleNow}
                    disabled={settleMutation.isPending || isOffline}
                    variant="primary"
                    style={styles.settleBtn}
                  />
                )}

                <Button
                  title={
                    toggleMutation.isPending
                      ? 'Saving...'
                      : isOffline
                      ? 'Needs a Connection'
                      : schedule.status === 'active'
                      ? 'Pause Schedule'
                      : 'Resume Schedule'
                  }
                  onPress={handleToggleStatus}
                  disabled={toggleMutation.isPending || isOffline}
                  variant="secondary"
                />
              </View>
            )}

            {/* ── Details Shelf ────────────────────────────────────────── */}
            {schedule && (
              <Card style={[styles.detailsCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
                <View style={styles.detailRow}>
                  <View style={styles.detailLabelRow}>
                    <Repeat size={15} color={colors.textMuted} />
                    <Text style={[styles.detailLabel, { color: colors.textMuted }]}>Frequency</Text>
                  </View>
                  <Text style={[styles.detailValue, { color: colors.textPrimary }]}>
                    {schedule.frequency ? schedule.frequency.charAt(0).toUpperCase() + schedule.frequency.slice(1) : 'Monthly'}
                  </Text>
                </View>

                <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />

                <View style={styles.detailRow}>
                  <View style={styles.detailLabelRow}>
                    <Calendar size={15} color={colors.textMuted} />
                    <Text style={[styles.detailLabel, { color: colors.textMuted }]}>Next Due Date</Text>
                  </View>
                  <Text style={[styles.detailValue, { color: colors.textPrimary }]}>
                    {schedule.next_due_date ? formatDate(schedule.next_due_date) : 'N/A'}
                  </Text>
                </View>

                {schedule.account?.name ? (
                  <>
                    <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />
                    <View style={styles.detailRow}>
                      <View style={styles.detailLabelRow}>
                        <Landmark size={15} color={colors.textMuted} />
                        <Text style={[styles.detailLabel, { color: colors.textMuted }]}>Account</Text>
                      </View>
                      <Text style={[styles.detailValue, { color: colors.textPrimary }]}>
                        {schedule.account.name}
                      </Text>
                    </View>
                  </>
                ) : null}

                <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />

                <View style={styles.detailRow}>
                  <View style={styles.detailLabelRow}>
                    <Clock size={15} color={colors.textMuted} />
                    <Text style={[styles.detailLabel, { color: colors.textMuted }]}>Last Paid</Text>
                  </View>
                  <Text style={[styles.detailValue, { color: colors.textPrimary }]}>
                    {schedule.last_paid_date ? formatDate(schedule.last_paid_date) : 'Never'}
                  </Text>
                </View>

                <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />

                <View style={styles.detailRow}>
                  <View style={styles.detailLabelRow}>
                    <Tag size={15} color={colors.textMuted} />
                    <Text style={[styles.detailLabel, { color: colors.textMuted }]}>Cycles Completed</Text>
                  </View>
                  <Text style={[styles.detailValue, { color: colors.textPrimary }]}>
                    {schedule.cycles_completed ?? 0}
                    {schedule.total_cycles ? ` / ${schedule.total_cycles}` : ''}
                  </Text>
                </View>
              </Card>
            )}

            {/* ── Settlement History Log Section ──────────────────────── */}
            <View style={styles.historyHeaderRow}>
              <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
                Settlement History
              </Text>
              <Text style={[styles.historyCount, { color: colors.textMuted }]}>
                {transactions.length} record{transactions.length !== 1 ? 's' : ''}
              </Text>
            </View>

            {transactions.length > 0 ? (
              <View style={styles.logsList}>
                {transactions.map((tx: SettlementTransaction) => {
                  const isTxIncome = tx.type === 'credit';
                  const txTone = isTxIncome ? 'income' : 'expense';
                  const txAmountColor = colors[txTone];

                  return (
                    <Card
                      key={tx.id}
                      style={[styles.logCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}
                    >
                      <TouchableOpacity
                        onPress={() => router.push({ pathname: '/modal/transaction-detail', params: { id: tx.id } })}
                        activeOpacity={0.75}
                      >
                        <View style={styles.logCardTop}>
                          <View style={styles.logMainLeft}>
                            <View
                              style={[
                                styles.logIconBox,
                                { backgroundColor: `${txAmountColor}15`, borderColor: `${txAmountColor}30` },
                              ]}
                            >
                              {isTxIncome ? (
                                <ArrowDownLeft size={14} color={colors.income} />
                              ) : (
                                <ArrowUpRight size={14} color={colors.expense} />
                              )}
                            </View>
                            <View style={styles.logTitleGroup}>
                              <Text style={[styles.logTitle, { color: colors.textPrimary }]} numberOfLines={1}>
                                {tx.description || schedule?.name || 'Settlement Transaction'}
                              </Text>
                              <View style={styles.logMetaRow}>
                                <Calendar size={11} color={colors.textMuted} />
                                <Text style={[styles.logMetaText, { color: colors.textMuted }]}>
                                  {formatDate(tx.transaction_date)}
                                </Text>
                                {tx.account && (
                                  <>
                                    <Text style={[styles.logMetaDot, { color: colors.textMuted }]}>·</Text>
                                    <Landmark size={11} color={colors.textMuted} />
                                    <Text style={[styles.logMetaText, { color: colors.textMuted }]} numberOfLines={1}>
                                      {tx.account.name}
                                    </Text>
                                  </>
                                )}
                              </View>
                            </View>
                          </View>

                          <View style={styles.logMainRight}>
                            <MoneyText
                              value={tx.amount}
                              currency={itemCurrency}
                              variant="sm"
                              tone={txTone}
                              showSign={true}
                            />
                            <View style={[styles.settledBadge, { backgroundColor: `${colors.income}15`, borderColor: `${colors.income}30` }]}>
                              <Text style={[styles.settledBadgeText, { color: colors.income }]}>Settled</Text>
                            </View>
                          </View>
                        </View>
                      </TouchableOpacity>
                    </Card>
                  );
                })}
              </View>
            ) : (
              <Card style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
                <Clock size={28} color={colors.textMuted} style={{ marginBottom: 8 }} />
                <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>No Settlements Yet</Text>
                <Text style={[styles.emptySub, { color: colors.textMuted }]}>
                  When you settle this recurring rule, records of past transactions will appear here.
                </Text>
              </Card>
            )}

            {/* ── Destructive Action ──────────────────────────────────── */}
            {schedule && (
              <TouchableOpacity
                style={[
                  styles.deleteBtn,
                  { borderColor: `${colors.danger}30`, backgroundColor: `${colors.danger}0A` },
                  (deleteMutation.isPending || isOffline) && { opacity: 0.5 },
                ]}
                onPress={handleDelete}
                disabled={deleteMutation.isPending || isOffline}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="Delete recurring schedule"
              >
                <Trash2 size={15} color={colors.danger} />
                <Text style={[styles.deleteBtnText, { color: colors.danger }]}>
                  {deleteMutation.isPending
                    ? 'Deleting...'
                    : isOffline
                    ? 'Needs a Connection'
                    : 'Delete Recurring Schedule'}
                </Text>
              </TouchableOpacity>
            )}
          </>
        )}
      </ScrollView>
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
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
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
  },
  editBtnText: {
    ...typography.body.sm,
    fontSize: 12,
    fontWeight: '600',
  },
  closeBtn: {
    padding: 4,
  },
  scrollContent: {
    padding: 16,
  },
  errorCard: {
    padding: 20,
    alignItems: 'center',
    gap: 12,
  },
  errorText: {
    ...typography.body.md,
    textAlign: 'center',
  },
  heroSection: {
    alignItems: 'center',
    paddingVertical: 18,
    gap: 8,
  },
  typeIconBox: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  descriptionText: {
    ...typography.heading.sm,
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  typeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
    borderWidth: 1,
  },
  typeBadgeText: {
    ...typography.body.xs,
    fontSize: 11,
    fontWeight: '600',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
    borderWidth: 1,
  },
  statusBadgeText: {
    ...typography.body.xs,
    fontSize: 11,
    fontWeight: '600',
  },
  actionsCard: {
    gap: 10,
    marginBottom: 20,
  },
  settleBtn: {
    marginBottom: 2,
  },
  detailsCard: {
    padding: 16,
    marginBottom: 20,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  detailLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailLabel: {
    ...typography.body.sm,
    fontSize: 13,
  },
  detailValue: {
    ...typography.body.sm,
    fontSize: 13,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    marginVertical: 10,
  },
  historyHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: {
    ...typography.heading.sm,
    fontSize: 14,
    fontWeight: '600',
  },
  historyCount: {
    ...typography.body.xs,
    fontSize: 12,
  },
  logsList: {
    gap: 8,
    marginBottom: 20,
  },
  logCard: {
    padding: 12,
  },
  logCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  logMainLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  logIconBox: {
    width: 32,
    height: 32,
    borderRadius: 6,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logTitleGroup: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  logTitle: {
    ...typography.body.md,
    fontSize: 13,
    fontWeight: '600',
  },
  logMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  logMetaText: {
    ...typography.body.xs,
    fontSize: 11,
  },
  logMetaDot: {
    fontSize: 10,
  },
  logMainRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
  settledBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
  },
  settledBadgeText: {
    ...typography.body.xs,
    fontSize: 10,
    fontWeight: '600',
  },
  emptyCard: {
    padding: 24,
    alignItems: 'center',
    marginBottom: 20,
  },
  emptyTitle: {
    ...typography.heading.sm,
    fontSize: 14,
    marginBottom: 4,
  },
  emptySub: {
    ...typography.body.sm,
    fontSize: 12,
    textAlign: 'center',
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 4,
  },
  deleteBtnText: {
    ...typography.body.sm,
    fontSize: 13,
    fontWeight: '600',
  },
});
