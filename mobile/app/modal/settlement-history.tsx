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
} from 'lucide-react-native';
import { useRecurringHistory, useSettleRecurring, useDeleteRecurring, useToggleRecurring } from '../../src/api/hooks/useRecurring';
import { HeaderTag } from '../../src/components/ui/HeaderTag';
import { Card } from '../../src/components/ui/Card';
import { Button } from '../../src/components/ui/Button';
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../src/theme/colors';
import { radii } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';
import { useCurrency } from '../../src/hooks/useCurrency';
import { formatDate } from '../../src/utils/dates';
import { useToastStore } from '../../src/store/toastStore';
import { getErrorMessage } from '../../src/utils/errorMessage';
import type { SettlementTransaction } from '../../src/api/client';

export default function SettlementHistoryModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { format } = useCurrency();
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
  const amountColor = isIncome ? colors.income : isExpense ? colors.expense : colors.transfer;
  const prefix = isIncome ? '+' : isExpense ? '-' : '';

  const handleSettleNow = () => {
    if (!recurringId) return;
    useToastStore.getState().showConfirm({
      title: "Settle Schedule",
      message: `Record settlement for ${schedule?.name || 'this schedule'}?`,
      confirmText: "SETTLE NOW",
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
                type: "success",
                title: "Settlement Recorded",
                message: "Settlement recorded successfully.",
              });
              refetch();
            },
            onError: (e: unknown) => {
              useToastStore.getState().showToast({
                type: "error",
                title: "Settlement Failed",
                message: getErrorMessage(e, "Failed to settle item."),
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
    const actionLabel = isCurrentlyActive ? "Pause Schedule" : "Resume Schedule";
    useToastStore.getState().showConfirm({
      title: `${actionLabel}?`,
      message: `Are you sure you want to ${isCurrentlyActive ? 'pause' : 'resume'} "${schedule.name}"?`,
      confirmText: isCurrentlyActive ? "PAUSE" : "RESUME",
      isDestructive: false,
      tone: isCurrentlyActive ? "warning" : undefined,
      onConfirm: () => {
        toggleMutation.mutate(recurringId, {
          onSuccess: () => {
            useToastStore.getState().showToast({
              type: "success",
              title: "Schedule Updated",
              message: `Schedule ${isCurrentlyActive ? 'paused' : 'resumed'}.`,
            });
            refetch();
          },
          onError: (e: unknown) => {
            useToastStore.getState().showToast({
              type: "error",
              title: "Update Failed",
              message: getErrorMessage(e, "Failed to update schedule status."),
            });
          },
        });
      },
    });
  };

  const handleEdit = () => {
    if (!recurringId) return;
    router.replace({ pathname: "/modal/recurring-form", params: { id: recurringId } });
  };

  const handleDelete = () => {
    if (!recurringId) return;
    useToastStore.getState().showConfirm({
      title: "Delete Rule",
      message: `Remove schedule "${schedule?.name || 'this rule'}"?`,
      confirmText: "DELETE",
      isDestructive: true,
      onConfirm: () => {
        deleteMutation.mutate(recurringId, {
          onSuccess: () => {
            useToastStore.getState().showToast({
              type: "success",
              title: "Rule Deleted",
              message: `Schedule "${schedule?.name || 'Rule'}" was removed.`,
            });
            router.back();
          },
          onError: (e: unknown) => {
            useToastStore.getState().showToast({
              type: "error",
              title: "Delete Failed",
              message: getErrorMessage(e, "Failed to delete recurring rule."),
            });
          },
        });
      },
    });
  };

  if (isLoading && !schedule) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <ModalSheet style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={{ flex: 1, paddingRight: 12 }}>
          <HeaderTag label="SETTLEMENT HISTORY" />
          <Text style={styles.headerTitle} numberOfLines={1}>
            {schedule?.name || 'Recurring Schedule Details'}
          </Text>
        </View>
        <TouchableOpacity onPress={() => router.back()} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <X size={22} color={colors.textMuted} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom + 20, 32) },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        {isError ? (
          <Card style={styles.errorCard}>
            <AlertCircle size={20} color={colors.danger} />
            <Text style={styles.errorText}>{getErrorMessage(error, 'Failed to load schedule details')}</Text>
            <Button title="RETRY" onPress={() => refetch()} variant="secondary" />
          </Card>
        ) : (
          <>
            {/* Amount & Status Banner Card */}
            {schedule && (
              <Card style={styles.amountCard}>
                <View style={[styles.typeIconBox, { backgroundColor: `${amountColor}15` }]}>
                  {isIncome ? (
                    <ArrowDownLeft size={28} color={colors.income} />
                  ) : isExpense ? (
                    <ArrowUpRight size={28} color={colors.expense} />
                  ) : (
                    <Repeat size={28} color={colors.transfer} />
                  )}
                </View>

                <Text style={[styles.amountText, { color: amountColor }]}>
                  {prefix}{format(Number(schedule.amount || 0))}
                </Text>
                <Text style={styles.descriptionText}>{schedule.name}</Text>

                <View style={styles.badgeRow}>
                  <View style={styles.typeBadge}>
                    <Text style={styles.typeBadgeText}>{(schedule.type || 'expense').toUpperCase()}</Text>
                  </View>
                  <View style={[styles.statusBadge, schedule.status === 'active' ? styles.activeBadge : styles.pausedBadge]}>
                    <Text style={[styles.statusBadgeText, schedule.status === 'active' ? styles.activeText : styles.pausedText]}>
                      {(schedule.status || 'active').toUpperCase()}
                    </Text>
                  </View>
                </View>
              </Card>
            )}

            {/* Details Grid Card */}
            {schedule && (
              <Card style={styles.detailsCard}>
                <View style={styles.detailRow}>
                  <View style={styles.detailLabelRow}>
                    <Repeat size={16} color={colors.textMuted} />
                    <Text style={styles.detailLabel}>Frequency</Text>
                  </View>
                  <Text style={styles.detailValue}>{(schedule.frequency || 'monthly').toUpperCase()}</Text>
                </View>

                <View style={styles.divider} />

                <View style={styles.detailRow}>
                  <View style={styles.detailLabelRow}>
                    <Calendar size={16} color={colors.textMuted} />
                    <Text style={styles.detailLabel}>Next Due Date</Text>
                  </View>
                  <Text style={styles.detailValue}>
                    {schedule.next_due_date ? formatDate(schedule.next_due_date) : 'N/A'}
                  </Text>
                </View>

                <View style={styles.divider} />

                <View style={styles.detailRow}>
                  <View style={styles.detailLabelRow}>
                    <Clock size={16} color={colors.textMuted} />
                    <Text style={styles.detailLabel}>Last Paid</Text>
                  </View>
                  <Text style={styles.detailValue}>
                    {schedule.last_paid_date ? formatDate(schedule.last_paid_date) : 'Never'}
                  </Text>
                </View>

                <View style={styles.divider} />

                <View style={styles.detailRow}>
                  <View style={styles.detailLabelRow}>
                    <Tag size={16} color={colors.textMuted} />
                    <Text style={styles.detailLabel}>Cycles Completed</Text>
                  </View>
                  <Text style={styles.detailValue}>
                    {schedule.cycles_completed ?? 0}
                    {schedule.total_cycles ? ` / ${schedule.total_cycles}` : ''}
                  </Text>
                </View>
              </Card>
            )}

            {/* Actions Section */}
            {schedule && (
              <View style={styles.actionsCard}>
                {schedule.status === 'active' && (
                  <Button
                    title={settleMutation.isPending ? "SETTLING..." : "SETTLE COMMITMENT NOW"}
                    onPress={handleSettleNow}
                    disabled={settleMutation.isPending}
                    style={styles.settleBtn}
                  />
                )}

                <View style={styles.secondaryActionRow}>
                  <Button
                    title={toggleMutation.isPending ? "SAVING..." : schedule.status === 'active' ? "PAUSE" : "RESUME"}
                    onPress={handleToggleStatus}
                    variant="secondary"
                    style={styles.flexBtn}
                  />
                  <Button
                    title="EDIT RULE"
                    onPress={handleEdit}
                    variant="secondary"
                    style={styles.flexBtn}
                  />
                  <Button
                    title="DELETE"
                    onPress={handleDelete}
                    variant="danger"
                    loading={deleteMutation.isPending}
                    style={styles.flexBtn}
                  />
                </View>
              </View>
            )}

            {/* Audit Trail Log Section */}
            <Text style={styles.sectionTitle}>SETTLEMENT HISTORY LOG</Text>

            {transactions.length > 0 ? (
              <View style={styles.logsList}>
                {transactions.map((tx: SettlementTransaction) => {
                  const isTxIncome = tx.type === 'credit';
                  const txAmountColor = isTxIncome ? colors.income : colors.expense;
                  const txPrefix = isTxIncome ? '+' : '-';

                  return (
                    <Card key={tx.id} style={styles.logCard}>
                      <TouchableOpacity
                        onPress={() => router.push({ pathname: '/modal/transaction-detail', params: { id: tx.id } })}
                        activeOpacity={0.75}
                      >
                        {/* Top Header Row */}
                        <View style={styles.logCardTop}>
                          <View style={styles.logMainLeft}>
                            <View style={[styles.logIconBox, { backgroundColor: `${txAmountColor}15` }]}>
                              {isTxIncome ? (
                                <ArrowDownLeft size={16} color={colors.income} />
                              ) : (
                                <ArrowUpRight size={16} color={colors.expense} />
                              )}
                            </View>
                            <View style={styles.logTitleGroup}>
                              <Text style={styles.logTitle} numberOfLines={1}>
                                {tx.description || schedule?.name || 'Settlement Transaction'}
                              </Text>
                              <View style={styles.logMetaRow}>
                                <Calendar size={11} color={colors.textMuted} />
                                <Text style={styles.logMetaText}>{formatDate(tx.transaction_date)}</Text>
                                {tx.account && (
                                  <>
                                    <Text style={styles.logMetaDot}>•</Text>
                                    <Landmark size={11} color={colors.textMuted} />
                                    <Text style={styles.logMetaText} numberOfLines={1}>
                                      {tx.type === 'transfer' && tx.to_account
                                        ? `${tx.account.name} → ${tx.to_account.name}`
                                        : tx.account.name}
                                    </Text>
                                  </>
                                )}
                              </View>
                            </View>
                          </View>

                          <View style={styles.logMainRight}>
                            <Text style={[styles.logAmount, { color: txAmountColor }]}>
                              {txPrefix}{format(Number(tx.amount || 0))}
                            </Text>
                            <View style={styles.settledBadge}>
                              <Text style={styles.settledBadgeText}>SETTLED</Text>
                            </View>
                          </View>
                        </View>

                        {/* Reference Footer Box */}
                        {tx.reference && (
                          <View style={styles.logFooterRow}>
                            <View style={styles.logRefBadge}>
                              <Text style={styles.logRefTag}>REF:</Text>
                              <Text style={styles.logRefValue} numberOfLines={1} ellipsizeMode="middle">
                                {tx.reference}
                              </Text>
                            </View>
                          </View>
                        )}
                      </TouchableOpacity>
                    </Card>
                  );
                })}
              </View>
            ) : (
              <Card style={styles.emptyCard}>
                <Clock size={32} color={colors.textMuted} style={{ marginBottom: 8 }} />
                {schedule && schedule.cycles_completed > 0 ? (
                  <>
                    <Text style={styles.emptyTitle}>Off-Ledger Settlement Recorded</Text>
                    <Text style={styles.emptySub}>
                      This schedule completed {schedule.cycles_completed} cycle(s)
                      {schedule.last_paid_date ? ` (last on ${formatDate(schedule.last_paid_date)})` : ''},
                      but no linked transaction was posted to your ledger at that time.
                    </Text>
                  </>
                ) : (
                  <>
                    <Text style={styles.emptyTitle}>No Settlement History Logged</Text>
                    <Text style={styles.emptySub}>
                      No settlement activity recorded for this recurring schedule yet.
                    </Text>
                  </>
                )}
              </Card>
            )}
          </>
        )}
      </ScrollView>
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1.5,
    borderBottomColor: colors.borderStrong,
  },
  headerTitle: { ...typography.heading.card, color: colors.textPrimary, fontSize: 18 },
  headerSubtitle: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.primary,
    marginBottom: 2,
  },

  scrollContent: { padding: 16, paddingBottom: 60 },

  errorCard: { padding: 16, alignItems: 'center', gap: 8 },
  errorText: { ...typography.body.sm, color: colors.danger, textAlign: 'center' },

  // Amount & Type Banner Card — identical to TransactionDetailModal
  amountCard: {
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
  },
  typeIconBox: {
    width: 54,
    height: 54,
    borderRadius: radii.circle,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  amountText: {
    ...typography.display.lg,
    fontSize: 26,
    fontWeight: '700',
    marginBottom: 4,
  },
  descriptionText: {
    ...typography.heading.card,
    fontSize: 16,
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: 10,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: 2,
  },
  typeBadgeText: {
    ...typography.monoPrimary.tiny,
    color: colors.textSecondary,
    fontSize: 10,
    fontWeight: '700',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 2,
    borderWidth: 1,
  },
  activeBadge: { borderColor: `${colors.income}60`, backgroundColor: `${colors.income}15` },
  pausedBadge: { borderColor: `${colors.warning}60`, backgroundColor: `${colors.warning}15` },
  statusBadgeText: { ...typography.monoPrimary.tiny, fontSize: 10, fontWeight: '700' },
  activeText: { color: colors.income },
  pausedText: { color: colors.warning },

  // Details Grid Card — identical to TransactionDetailModal
  detailsCard: {
    padding: 16,
    marginBottom: 16,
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
    color: colors.textMuted,
  },
  detailValue: {
    ...typography.monoPrimary.sm,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderStrong,
    marginVertical: 10,
  },

  // Actions Section
  actionsCard: {
    gap: 10,
    marginBottom: 20,
  },
  settleBtn: {
    backgroundColor: colors.income,
    borderColor: colors.income,
  },
  secondaryActionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  flexBtn: {
    flex: 1,
  },

  sectionTitle: { ...typography.monoPrimary.label, color: colors.textMuted, fontSize: 10, marginBottom: 8, letterSpacing: 1 },

  // Logs List & Log Card
  logsList: {
    gap: 10,
    marginBottom: 20,
  },
  logCard: {
    padding: 14,
  },
  logCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  logMainLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  logIconBox: {
    width: 34,
    height: 34,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logTitleGroup: {
    flex: 1,
    gap: 3,
  },
  logTitle: {
    ...typography.heading.card,
    color: colors.textPrimary,
    fontSize: 14,
  },
  logMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexWrap: 'wrap',
  },
  logMetaText: {
    ...typography.monoPrimary.tiny,
    color: colors.textMuted,
    fontSize: 11,
  },
  logMetaDot: {
    color: colors.borderStrong,
    fontSize: 10,
  },
  logMainRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
  logAmount: {
    ...typography.monoPrimary.sm,
    fontSize: 14,
    fontWeight: '700',
  },
  settledBadge: {
    backgroundColor: `${colors.income}15`,
    borderWidth: 1,
    borderColor: colors.income,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 2,
  },
  settledBadgeText: {
    ...typography.monoPrimary.tiny,
    color: colors.income,
    fontSize: 9,
    fontWeight: '700',
  },

  logFooterRow: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.borderStrong,
  },
  logRefBadge: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: '100%',
  },
  logRefTag: {
    ...typography.monoPrimary.tiny,
    color: colors.textMuted,
    fontSize: 10,
    fontWeight: '700',
  },
  logRefValue: {
    ...typography.monoPrimary.tiny,
    color: colors.textSecondary,
    fontSize: 10,
    flex: 1,
  },

  emptyCard: { padding: 24, alignItems: 'center' },
  emptyTitle: { ...typography.heading.card, color: colors.textPrimary, fontSize: 14, marginBottom: 4, textAlign: 'center' },
  emptySub: { ...typography.body.sm, color: colors.textMuted, textAlign: 'center', lineHeight: 18 },
});
