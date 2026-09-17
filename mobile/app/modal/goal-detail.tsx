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
import {
  X,
  Target,
  Calendar,
  TrendingUp,
  Trash2,
  CheckCircle2,
  Wallet,
} from 'lucide-react-native';
import { useGoal, useDeleteGoal, useDepositGoal } from '../../src/api/hooks/useGoals';
import { useAccounts } from '../../src/api/hooks/useAccounts';
import type { Account } from '../../src/api/client';
import { getErrorMessage } from '../../src/utils/errorMessage';
import { validateAmountText, parseValidatedAmount } from '../../src/utils/moneyValidation';
import { Card } from '../../src/components/ui/Card';
import { HeaderTag } from '../../src/components/ui/HeaderTag';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { LoadingState, ErrorState } from '../../src/components/ui/QueryState';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../src/theme/colors';
import { typography } from '../../src/theme/typography';
import { useCurrency } from '../../src/hooks/useCurrency';
import { formatDate } from '../../src/utils/dates';
import { useToastStore } from '../../src/store/toastStore';

export default function GoalDetailModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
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
      <ModalSheet style={styles.container}>
        <LoadingState message="LOADING GOAL" />
      </ModalSheet>
    );
  }

  if (isError && !goal) {
    return (
      <ModalSheet style={styles.container}>
        <ErrorState
          message={getErrorMessage(error, 'Could not load this goal.')}
          onRetry={() => refetch()}
        />
      </ModalSheet>
    );
  }

  if (!goal) {
    return (
      <ModalSheet style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Goal Not Found</Text>
          <TouchableOpacity onPress={() => router.back()} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <X size={22} color={colors.textMuted} />
          </TouchableOpacity>
        </View>
        <View style={styles.notFoundContainer}>
          <Text style={styles.notFoundText}>The requested goal record could not be loaded.</Text>
          <Button title="CLOSE" onPress={() => router.back()} style={{ marginTop: 16 }} />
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
  const status = goal.status || (isCompleted ? 'completed' : 'active');

  const priorityColor =
    priority === 'high' ? colors.danger : priority === 'medium' ? colors.warning : colors.primary;

  // Calculate days remaining and required monthly pace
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
            title: 'Deposit Logged!',
            message: `Successfully added ${format(cappedAmount)} to ${title}.${
              cappedAmount < amountToAdd ? ` Capped at remaining ${format(remaining)}.` : ''
            }${cappedAmount >= remaining ? ' Savings Goal Achieved!' : ''}`,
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

  const handleDelete = () => {
    useToastStore.getState().showConfirm({
      title: 'Delete Goal',
      message: `Are you sure you want to remove "${title}"?`,
      confirmText: 'DELETE',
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
    <ModalSheet style={styles.container}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}
      >

      {/* Header */}
      <View style={styles.header}>
        <View style={{ flex: 1, paddingRight: 12 }}>
          <HeaderTag label="SAVINGS GOAL TRACKER" />
          <Text style={styles.headerTitle} numberOfLines={1}>
            {title}
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => router.back()}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityLabel="Close tracker"
        >
          <X size={22} color={colors.textMuted} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom + 20, 32) },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        {/* Status Badges Row */}
        <View style={styles.badgeRow}>
          <View
            style={[
              styles.statusBadge,
              {
                borderColor: isCompleted ? `${colors.primary}60` : `${colors.warning}60`,
                backgroundColor: isCompleted ? `${colors.primary}15` : `${colors.warning}15`,
              },
            ]}
          >
            {isCompleted ? (
              <CheckCircle2 size={11} color={colors.primary} style={{ marginRight: 4 }} />
            ) : (
              <Target size={11} color={colors.warning} style={{ marginRight: 4 }} />
            )}
            <Text
              style={[
                styles.statusBadgeText,
                { color: isCompleted ? colors.primary : colors.warning },
              ]}
            >
              {status.toUpperCase()}
            </Text>
          </View>

          <View style={[styles.priorityBadge, { borderColor: priorityColor }]}>
            <Text style={[styles.priorityBadgeText, { color: priorityColor }]}>
              {priority.toUpperCase()} PRIORITY
            </Text>
          </View>

          {goal.target_date ? (
            <View style={styles.dateTag}>
              <Calendar size={11} color={colors.textMuted} />
              <Text style={styles.dateText}>{formatDate(goal.target_date)}</Text>
            </View>
          ) : null}
        </View>

        {/* Hero Progress Display */}
        <Card style={styles.heroCard}>
          <View style={styles.heroTopRow}>
            <View>
              <Text style={styles.heroLabel}>CURRENT SAVED</Text>
              <Text style={styles.heroAmount}>{format(current)}</Text>
            </View>
            <View
              style={[
                styles.percentagePill,
                {
                  borderColor: isCompleted ? `${colors.primary}60` : `${colors.primary}60`,
                  backgroundColor: `${colors.primary}15`,
                },
              ]}
            >
              <Text style={styles.percentageText}>{percentage}%</Text>
            </View>
          </View>

          {/* High-Contrast Progress Bar Track */}
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${percentage}%`,
                  backgroundColor: isCompleted ? colors.primary : colors.primary,
                },
              ]}
            />
          </View>

          <View style={styles.heroFooterRow}>
            <Text style={styles.heroFooterText}>
              Target: <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>{format(target)}</Text>
            </Text>
            <Text style={styles.heroFooterText}>
              {isCompleted ? (
                <Text style={{ color: colors.primary, fontWeight: '700' }}>GOAL REACHED!</Text>
              ) : (
                <Text style={{ color: colors.textMuted }}>
                  Remaining: <Text style={{ color: colors.warning, fontWeight: '700' }}>{format(remaining)}</Text>
                </Text>
              )}
            </Text>
          </View>
        </Card>

        {/* Quick Deposit Contribution Box */}
        {!isCompleted && (
          <Card style={styles.depositCard}>
            <View style={styles.cardHeader}>
              <Wallet size={14} color={colors.primary} />
              <Text style={styles.cardTitle}>LOG SAVINGS CONTRIBUTION</Text>
            </View>

            <Input
              label="Deposit Amount"
              placeholder="e.g. 100"
              value={depositAmount}
              onChangeText={setDepositAmount}
              keyboardType="decimal-pad"
            />

            <Text style={styles.accountLabel}>Funding Account</Text>
            <View style={styles.accountRow}>
              {accounts.map((acc: Account) => {
                const selected = (depositAccountId || accounts[0]?.id) === acc.id;
                return (
                  <TouchableOpacity
                    key={acc.id}
                    style={[styles.accountChip, selected && styles.accountChipActive]}
                    onPress={() => setDepositAccountId(acc.id ?? '')}
                  >
                    <Text style={[styles.accountChipText, selected && styles.accountChipTextActive]}>
                      {(acc.name || '').toUpperCase()}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Quick Preset Chips */}
            <View style={styles.presetRow}>
              {[50, 100, 250, 500].map((preset) => (
                <TouchableOpacity
                  key={`preset-${preset}`}
                  style={styles.presetChip}
                  onPress={() => {
                    const currentVal = Number(depositAmount) || 0;
                    setDepositAmount(String(currentVal + preset));
                  }}
                  disabled={isPending}
                >
                  <Text style={styles.presetChipText}>+{format(preset).replace('.00', '')}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Button
              title="DEPOSIT FUNDS"
              onPress={() => handleDeposit()}
              loading={isPending}
              style={{ marginTop: 6 }}
            />
          </Card>
        )}

        {/* Analytics & Projections Grid */}
        <Card style={styles.analyticsCard}>
          <View style={styles.cardHeader}>
            <TrendingUp size={14} color={colors.primary} />
            <Text style={styles.cardTitle}>TARGET PROJECTIONS</Text>
          </View>

          <View style={styles.metricsGrid}>
            <View style={styles.gridCol}>
              <Text style={styles.gridLabel}>REMAINING</Text>
              <Text style={[styles.gridValue, { color: colors.primary }]}>{format(remaining)}</Text>
            </View>
            <View style={styles.gridDivider} />
            <View style={styles.gridCol}>
              <Text style={styles.gridLabel}>DAYS LEFT</Text>
              <Text style={styles.gridValue}>
                {daysRemaining !== null ? (daysRemaining > 0 ? `${daysRemaining}d` : 'Target Passed') : 'N/A'}
              </Text>
            </View>
            <View style={styles.gridDivider} />
            <View style={styles.gridCol}>
              <Text style={styles.gridLabel}>REQ. PACE</Text>
              <Text style={[styles.gridValue, { color: colors.warning }]}>
                {monthlyPace ? `${format(monthlyPace)}/mo` : 'N/A'}
              </Text>
            </View>
          </View>

          {description ? (
            <View style={styles.descriptionBox}>
              <Text style={styles.descriptionLabel}>NOTE / DESCRIPTION:</Text>
              <Text style={styles.descriptionText}>{description}</Text>
            </View>
          ) : null}
        </Card>

        {/* Bottom Action Stack */}
        <View style={styles.actionStack}>
          <Button
            title="EDIT GOAL DETAILS"
            onPress={() => {
              router.back();
              router.push({ pathname: '/modal/goal-form', params: { id: goal.id } });
            }}
          />

          <TouchableOpacity
            style={[styles.deleteBtn, isPending && { opacity: 0.5 }]}
            onPress={handleDelete}
            disabled={isPending}
          >
            <Trash2 size={16} color={colors.danger} />
            <Text style={styles.deleteBtnText}>DELETE GOAL</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
      </KeyboardAvoidingView>
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  loaderContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 2,
    borderBottomColor: colors.borderStrong,
  },
  headerSubtitle: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.primary,
    marginBottom: 2,
  },
  headerTitle: {
    ...typography.heading.lg,
    color: colors.textPrimary,
  },
  notFoundContainer: {
    padding: 24,
    alignItems: 'center',
  },
  notFoundText: {
    ...typography.body.md,
    color: colors.textMuted,
    textAlign: 'center',
  },
  content: {
    padding: 16,
    paddingBottom: 60,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
    flexWrap: 'wrap',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 2,
    borderWidth: 1,
  },
  statusBadgeText: {
    ...typography.monoPrimary.tiny,
    fontSize: 10,
    fontWeight: '700',
  },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 2,
    borderWidth: 1,
    backgroundColor: colors.surface,
  },
  priorityBadgeText: {
    ...typography.monoPrimary.tiny,
    fontSize: 10,
    fontWeight: '700',
  },
  dateTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginLeft: 'auto',
  },
  dateText: {
    ...typography.monoPrimary.tiny,
    color: colors.textMuted,
    fontSize: 10,
  },
  heroCard: {
    padding: 16,
    marginBottom: 12,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  heroLabel: {
    ...typography.monoPrimary.tiny,
    fontSize: 9,
    color: colors.textMuted,
    marginBottom: 2,
  },
  heroAmount: {
    ...typography.display.lg,
    fontSize: 28,
    color: colors.primary,
  },
  percentagePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 2,
    borderWidth: 1,
  },
  percentageText: {
    ...typography.monoPrimary.label,
    fontSize: 14,
    color: colors.primary,
    fontWeight: '700',
  },
  progressTrack: {
    height: 10,
    backgroundColor: colors.background,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    overflow: 'hidden',
    marginBottom: 10,
  },
  progressFill: {
    height: '100%',
    borderRadius: 1,
  },
  heroFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heroFooterText: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.textMuted,
  },
  depositCard: {
    padding: 14,
    marginBottom: 12,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  cardTitle: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.textPrimary,
  },
  presetRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  presetChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 2,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
  },
  presetChipText: {
    ...typography.monoPrimary.label,
    fontSize: 11,
    color: colors.primary,
    fontWeight: '700',
  },
  accountLabel: {
    ...typography.monoPrimary.label,
    fontSize: 11,
    color: colors.textSecondary,
    marginBottom: 8,
    marginTop: 4,
  },
  accountRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  accountChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 2,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  accountChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  accountChipText: { ...typography.monoPrimary.label, fontSize: 11, color: colors.textMuted },
  accountChipTextActive: { color: colors.white },
  analyticsCard: {
    padding: 14,
    marginBottom: 16,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
  },
  metricsGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  gridCol: {
    flex: 1,
    alignItems: 'center',
  },
  gridDivider: {
    width: 1,
    height: 24,
    backgroundColor: colors.borderStrong,
  },
  gridLabel: {
    ...typography.monoPrimary.tiny,
    fontSize: 8.5,
    color: colors.textMuted,
    marginBottom: 2,
  },
  gridValue: {
    ...typography.monoPrimary.sm,
    fontSize: 12,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  descriptionBox: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.borderStrong,
  },
  descriptionLabel: {
    ...typography.monoPrimary.tiny,
    fontSize: 8.5,
    color: colors.textMuted,
    marginBottom: 4,
  },
  descriptionText: {
    ...typography.body.sm,
    color: colors.textPrimary,
  },
  actionStack: {
    gap: 10,
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: `${colors.danger}60`,
    backgroundColor: `${colors.danger}15`,
  },
  deleteBtnText: {
    ...typography.monoPrimary.label,
    fontSize: 11,
    color: colors.danger,
  },
});
