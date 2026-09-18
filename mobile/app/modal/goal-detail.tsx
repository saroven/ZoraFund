import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useNetworkStore } from '../../src/store/networkStore';
import { OfflineEditNotice } from '../../src/components/common/OfflineEditNotice';
import {
  X,
  Target,
  Calendar,
  TrendingUp,
  Trash2,
  CheckCircle2,
  Wallet,
  Edit2,
} from 'lucide-react-native';
import { useGoal, useDeleteGoal, useDepositGoal } from '../../src/api/hooks/useGoals';
import { useAccounts } from '../../src/api/hooks/useAccounts';
import type { Account } from '../../src/api/client';
import { getErrorMessage } from '../../src/utils/errorMessage';
import { validateAmountText, parseValidatedAmount } from '../../src/utils/moneyValidation';
import { Card } from '../../src/components/ui/Card';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { MoneyText } from '../../src/components/ui/MoneyText';
import { Progress } from '../../src/components/ui/Progress';
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { ErrorState } from '../../src/components/ui/QueryState';
import { Skeleton } from '../../src/components/ui/Skeleton';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../src/theme/useTheme';
import { typography } from '../../src/theme/typography';
import { useCurrency } from '../../src/hooks/useCurrency';
import { formatDate } from '../../src/utils/dates';
import { useToastStore } from '../../src/store/toastStore';

export default function GoalDetailModal() {
  const router = useRouter();
  const isOffline = useNetworkStore((state) => !state.isConnected);
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { format: formatBase, resolveCurrency } = useCurrency();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [depositAmount, setDepositAmount] = useState('');
  const [depositAccountId, setDepositAccountId] = useState('');

  const { data: goal, isLoading, isError, error, refetch } = useGoal(id);
  const goalCurrency = resolveCurrency(goal?.currency || goal?.account?.currency);
  const format = (val: number | string | null | undefined) => formatBase(val, goalCurrency);
  const { data: accountsData } = useAccounts();
  const accounts = Array.isArray(accountsData?.accounts) ? accountsData.accounts : [];

  const depositMutation = useDepositGoal();
  const deleteMutation = useDeleteGoal();
  const isPending = depositMutation.isPending || deleteMutation.isPending;

  if (isLoading && !goal) {
    return (
      <ModalSheet style={[styles.container, { backgroundColor: colors.background }]}>
        <Skeleton.Detail rows={3} />
      </ModalSheet>
    );
  }

  if (isError && !goal) {
    return (
      <ModalSheet style={[styles.container, { backgroundColor: colors.background }]}>
        <ErrorState
          message={getErrorMessage(error, 'Could not load this goal.')}
          onRetry={() => refetch()}
        />
      </ModalSheet>
    );
  }

  if (!goal) {
    return (
      <ModalSheet style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { borderBottomColor: colors.borderSubtle }]}>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Goal Not Found</Text>
          <TouchableOpacity
            onPress={() => router.back()}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            accessibilityRole="button"
            accessibilityLabel="Close"
          >
            <X size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
        <View style={styles.notFoundContainer}>
          <Text style={[styles.notFoundText, { color: colors.textSecondary }]}>
            The requested savings goal could not be found.
          </Text>
          <Button title="Close" onPress={() => router.back()} style={{ marginTop: 16 }} />
        </View>
      </ModalSheet>
    );
  }

  const current = Number(goal.current_amount ?? 0);
  const target = Number(goal.target_amount ?? 1);
  const remaining = Math.max(0, target - current);
  const percentage = Math.min(100, Math.round((current / target) * 100));
  const isCompleted = percentage >= 100 || goal.status === 'completed';

  const title = goal.name ?? 'Savings Goal';
  const description = goal.description;
  const priority = goal.priority || 'medium';
  const priorityColor =
    priority === 'high' ? colors.danger : priority === 'medium' ? colors.warning : colors.primary;

  let daysRemaining: number | null = null;
  let monthsRemaining: number | null = null;
  let monthlyPace: number | null = null;

  if (goal.target_date) {
    const targetDateObj = new Date(goal.target_date);
    const today = new Date();
    const diffTime = targetDateObj.getTime() - today.getTime();
    daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    if (daysRemaining > 0) {
      monthsRemaining = Math.max(1, Math.ceil(daysRemaining / 30));
      monthlyPace = Math.ceil(remaining / monthsRemaining);
    }
  }

  const handleDeposit = () => {
    if (depositMutation.isPending) return;
    const amountErr = validateAmountText(depositAmount, { label: 'Deposit amount' });
    if (amountErr) {
      return useToastStore.getState().showToast({
        type: 'warning',
        title: 'Validation Error',
        message: amountErr,
      });
    }
    const amountToAdd = parseValidatedAmount(depositAmount);
    const accountId = depositAccountId || accounts[0]?.id;
    if (!accountId) {
      return useToastStore.getState().showToast({
        type: 'warning',
        title: 'Validation Error',
        message: 'Please select a funding account.',
      });
    }
    const cappedAmount = Math.min(amountToAdd, remaining || amountToAdd);

    depositMutation.mutate(
      {
        id: goal.id!,
        payload: { amount: cappedAmount, account_id: accountId },
      },
      {
        onSuccess: () => {
          setDepositAmount('');
          useToastStore.getState().showToast({
            type: 'success',
            title: 'Deposit Logged',
            message: `Added ${format(cappedAmount)} to ${title}.${
              cappedAmount >= remaining ? ' Savings goal completed!' : ''
            }`,
          });
        },
        onError: (e: unknown) =>
          useToastStore.getState().showToast({
            type: 'error',
            title: 'Deposit Failed',
            message: getErrorMessage(e, 'Failed to update goal deposit.'),
          }),
      }
    );
  };

  const handleEdit = () => {
    router.push({ pathname: '/modal/goal-form', params: { id: goal.id } });
  };

  const handleDelete = () => {
    useToastStore.getState().showConfirm({
      title: 'Delete Savings Goal',
      message: `Are you sure you want to remove "${title}"? Tracked savings history will be removed.`,
      confirmText: 'Delete',
      isDestructive: true,
      onConfirm: () => {
        deleteMutation.mutate(goal.id!, {
          onSuccess: () => {
            useToastStore.getState().showToast({
              type: 'success',
              title: 'Goal Deleted',
              message: `"${title}" was removed.`,
            });
            router.back();
          },
          onError: (e: unknown) =>
            useToastStore.getState().showToast({
              type: 'error',
              title: 'Delete Failed',
              message: getErrorMessage(e, 'Failed to delete goal.'),
            }),
        });
      },
    });
  };

  return (
    <ModalSheet style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}
      >
        {/* ── Header ─────────────────────────────────────────────────── */}
        <View style={[styles.header, { borderBottomColor: colors.borderSubtle }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.headerTitle, { color: colors.textPrimary }]} numberOfLines={1}>
              Goal Details
            </Text>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity
              onPress={handleEdit}
              style={[
                styles.editBtn,
                { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
              ]}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Edit goal"
            >
              <Edit2 size={13} color={colors.textPrimary} />
              <Text style={[styles.editBtnText, { color: colors.textPrimary }]}>Edit</Text>
            </TouchableOpacity>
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
            styles.content,
            { paddingBottom: Math.max(insets.bottom + 24, 36) },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          {/* ── Hero Savings Progress Card ────────────────────────────── */}
          <Card style={[styles.heroCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
            <View style={styles.heroTopRow}>
              <View style={[styles.heroIconBox, { backgroundColor: colors.surfaceElevated }]}>
                <Target size={20} color={colors.primary} />
              </View>
              <View style={styles.heroTitleGroup}>
                <Text style={[styles.goalName, { color: colors.textPrimary }]} numberOfLines={1}>
                  {title}
                </Text>
                <Text style={[styles.heroSubtitle, { color: colors.textSecondary }]}>
                  {percentage}% saved · {format(remaining)} remaining
                </Text>
              </View>

              <View style={styles.badgeStack}>
                <View
                  style={[
                    styles.priorityBadge,
                    { borderColor: priorityColor, backgroundColor: `${priorityColor}15` },
                  ]}
                >
                  <Text style={[styles.priorityBadgeText, { color: priorityColor }]}>
                    {priority.charAt(0).toUpperCase() + priority.slice(1)}
                  </Text>
                </View>

                {isCompleted && (
                  <View
                    style={[
                      styles.completedBadge,
                      { borderColor: `${colors.income}40`, backgroundColor: `${colors.income}15` },
                    ]}
                  >
                    <CheckCircle2 size={10} color={colors.income} style={{ marginRight: 3 }} />
                    <Text style={[styles.completedBadgeText, { color: colors.income }]}>Done</Text>
                  </View>
                )}
              </View>
            </View>

            <View style={styles.balanceDisplay}>
              <Text style={[styles.balanceLabel, { color: colors.textMuted }]}>Current Saved Amount</Text>
              <MoneyText
                value={current}
                currency={goalCurrency}
                variant="hero"
                tone="income"
                showSign={false}
              />
              <Text style={[styles.targetSubtext, { color: colors.textMuted }]}>
                Target: {format(target)}
              </Text>
            </View>

            {/* Savings Progress Bar */}
            <Progress
              value={current}
              max={target}
              tone="income"
              height={6}
              style={{ marginVertical: 10 }}
            />
          </Card>

          {/* ── Deposit Funds Card ────────────────────────────────────── */}
          {!isCompleted && (
            <Card style={[styles.depositCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
              <View style={styles.cardHeader}>
                <Wallet size={15} color={colors.primary} />
                <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Deposit Savings</Text>
              </View>

              <Input
                label="Deposit Amount"
                placeholder="e.g. 100"
                value={depositAmount}
                onChangeText={setDepositAmount}
                keyboardType="decimal-pad"
              />

              {accounts.length > 0 && (
                <View style={styles.accountSection}>
                  <Text style={[styles.accountLabel, { color: colors.textSecondary }]}>Funding Account</Text>
                  <View style={styles.accountRow}>
                    {accounts.map((acc: Account) => {
                      const fallback = accounts[0]?.id;
                      const selected = (depositAccountId || fallback) === acc.id;
                      return (
                        <TouchableOpacity
                          key={acc.id}
                          style={[
                            styles.accountChip,
                            {
                              borderColor: selected ? colors.primary : colors.borderSubtle,
                              backgroundColor: selected ? `${colors.primary}15` : colors.surfaceElevated,
                            },
                          ]}
                          onPress={() => setDepositAccountId(acc.id ?? '')}
                        >
                          <Text
                            style={[
                              styles.accountChipText,
                              { color: selected ? colors.primary : colors.textSecondary },
                            ]}
                          >
                            {acc.name}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              )}

              {/* Quick Preset Buttons */}
              <View style={styles.presetRow}>
                {[50, 100, 250, 500].map((preset) => (
                  <TouchableOpacity
                    key={`dep-${preset}`}
                    style={[
                      styles.presetChip,
                      { backgroundColor: colors.surfaceElevated, borderColor: colors.borderSubtle },
                    ]}
                    onPress={() => {
                      const currentVal = Number(depositAmount) || 0;
                      setDepositAmount(String(currentVal + preset));
                    }}
                    disabled={isPending || isOffline}
                  >
                    <Text style={[styles.presetChipText, { color: colors.textPrimary }]}>
                      +{format(preset).replace('.00', '')}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <OfflineEditNotice message="Logging a deposit needs a connection." />

              <Button
                title={
                  depositMutation.isPending
                    ? 'Logging Deposit...'
                    : isOffline
                    ? 'Needs a Connection'
                    : 'Deposit Funds'
                }
                onPress={handleDeposit}
                loading={depositMutation.isPending}
                disabled={depositMutation.isPending || isOffline}
                variant="primary"
                style={{ marginTop: 12 }}
              />
            </Card>
          )}

          {/* ── Target Intelligence & Projections Shelf ───────────────── */}
          <Card style={[styles.analyticsCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
            <View style={styles.cardHeader}>
              <TrendingUp size={15} color={colors.primary} />
              <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Target Projections</Text>
            </View>

            <View style={styles.metricsGrid}>
              <View style={styles.gridCol}>
                <Text style={[styles.gridLabel, { color: colors.textMuted }]}>Remaining</Text>
                <Text style={[styles.gridValue, { color: colors.textPrimary }]}>
                  {format(remaining)}
                </Text>
              </View>
              <View style={[styles.gridDivider, { backgroundColor: colors.borderSubtle }]} />
              <View style={styles.gridCol}>
                <Text style={[styles.gridLabel, { color: colors.textMuted }]}>Days Left</Text>
                <Text style={[styles.gridValue, { color: colors.textPrimary }]}>
                  {daysRemaining !== null ? (daysRemaining > 0 ? `${daysRemaining}d` : 'Target Passed') : 'N/A'}
                </Text>
              </View>
              <View style={[styles.gridDivider, { backgroundColor: colors.borderSubtle }]} />
              <View style={styles.gridCol}>
                <Text style={[styles.gridLabel, { color: colors.textMuted }]}>Req. Pace</Text>
                <Text style={[styles.gridValue, { color: colors.primary }]}>
                  {monthlyPace ? `${format(monthlyPace)}/mo` : 'N/A'}
                </Text>
              </View>
            </View>

            {goal.target_date ? (
              <View style={styles.targetDateRow}>
                <Calendar size={13} color={colors.textMuted} />
                <Text style={[styles.targetDateText, { color: colors.textSecondary }]}>
                  Target Date: {formatDate(goal.target_date)}
                </Text>
              </View>
            ) : null}

            {description ? (
              <>
                <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />
                <View style={styles.descriptionBox}>
                  <Text style={[styles.descriptionLabel, { color: colors.textMuted }]}>Notes</Text>
                  <Text style={[styles.descriptionText, { color: colors.textSecondary }]}>{description}</Text>
                </View>
              </>
            ) : null}
          </Card>

          {/* ── Destructive Action ────────────────────────────────────── */}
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
            accessibilityLabel="Delete savings goal"
          >
            <Trash2 size={15} color={colors.danger} />
            <Text style={[styles.deleteBtnText, { color: colors.danger }]}>
              {deleteMutation.isPending
                ? 'Deleting...'
                : isOffline
                ? 'Needs a Connection'
                : 'Delete Savings Goal'}
            </Text>
          </TouchableOpacity>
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
  content: {
    padding: 16,
    gap: 16,
  },
  notFoundContainer: {
    padding: 32,
    alignItems: 'center',
  },
  notFoundText: {
    ...typography.body.md,
    textAlign: 'center',
  },
  heroCard: {
    padding: 16,
    borderRadius: 8,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  heroIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroTitleGroup: {
    flex: 1,
    gap: 2,
  },
  goalName: {
    ...typography.heading.sm,
    fontSize: 16,
    fontWeight: '700',
  },
  heroSubtitle: {
    ...typography.body.xs,
    fontSize: 12,
  },
  badgeStack: {
    alignItems: 'flex-end',
    gap: 4,
  },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    borderWidth: 1,
  },
  priorityBadgeText: {
    ...typography.body.xs,
    fontSize: 10,
    fontWeight: '600',
  },
  completedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    borderWidth: 1,
  },
  completedBadgeText: {
    ...typography.body.xs,
    fontSize: 10,
    fontWeight: '600',
  },
  balanceDisplay: {
    alignItems: 'center',
    paddingVertical: 8,
    gap: 4,
  },
  balanceLabel: {
    ...typography.body.xs,
    fontSize: 11,
    letterSpacing: 0.5,
  },
  targetSubtext: {
    ...typography.body.xs,
    fontSize: 12,
  },
  depositCard: {
    padding: 16,
    borderRadius: 8,
    gap: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  cardTitle: {
    ...typography.heading.sm,
    fontSize: 14,
    fontWeight: '600',
  },
  accountSection: {
    gap: 6,
  },
  accountLabel: {
    ...typography.body.xs,
    fontSize: 12,
  },
  accountRow: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
  },
  accountChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
  },
  accountChipText: {
    ...typography.body.xs,
    fontSize: 11,
    fontWeight: '500',
  },
  presetRow: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
    marginTop: 2,
  },
  presetChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
  },
  presetChipText: {
    ...typography.body.xs,
    fontSize: 11,
    fontWeight: '600',
  },
  analyticsCard: {
    padding: 16,
    borderRadius: 8,
    gap: 12,
  },
  metricsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  gridCol: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
  },
  gridDivider: {
    width: 1,
    height: 32,
  },
  gridLabel: {
    ...typography.body.xs,
    fontSize: 11,
    textAlign: 'center',
  },
  gridValue: {
    ...typography.tabular.sm,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  targetDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingTop: 4,
  },
  targetDateText: {
    ...typography.body.xs,
    fontSize: 12,
  },
  divider: {
    height: 1,
    marginVertical: 4,
  },
  descriptionBox: {
    gap: 4,
  },
  descriptionLabel: {
    ...typography.body.xs,
    fontSize: 11,
  },
  descriptionText: {
    ...typography.body.sm,
    fontSize: 13,
    lineHeight: 18,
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
