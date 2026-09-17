import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import {
  X,
  Landmark,
  CreditCard,
  PiggyBank,
  Briefcase,
  ShieldCheck,
  ShieldAlert,
} from 'lucide-react-native';
import { useAccount, useDeleteAccount } from '../../src/api/hooks/useAccounts';
import type { Account } from '../../src/api/client';
import { Card } from '../../src/components/ui/Card';
import { HeaderTag } from '../../src/components/ui/HeaderTag';
import { Button } from '../../src/components/ui/Button';
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { LoadingState, ErrorState } from '../../src/components/ui/QueryState';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../src/theme/colors';
import { typography } from '../../src/theme/typography';
import { formatCurrency } from '../../src/utils/currency';
import { useToastStore } from '../../src/store/toastStore';
import { getErrorMessage } from '../../src/utils/errorMessage';

export default function AccountDetailModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id?: string }>();

  const { data: account, isLoading, isError, error, refetch } = useAccount(id);
  const deleteMutation = useDeleteAccount();

  if (isLoading) {
    return (
      <ModalSheet style={styles.container}>
        <LoadingState message="LOADING ACCOUNT" />
      </ModalSheet>
    );
  }

  if (isError || !account) {
    return (
      <ModalSheet style={styles.container}>
        <ErrorState
          message={
            !isError
              ? 'This account could not be found. It may have been deleted.'
              : getErrorMessage(error, 'Could not load this account.')
          }
          onRetry={() => refetch()}
        />
      </ModalSheet>
    );
  }

  const acc: Account = account;
  const balance = Number(acc.balance || 0);
  const isNegative = balance < 0;
  const typeLabel = (acc.type || 'bank').toUpperCase();
  const currency = acc.currency || 'BDT';

  const getAccountIcon = (type?: string) => {
    switch (type) {
      case 'bank':
        return <Landmark size={22} color={colors.primary} />;
      case 'wallet':
        return <PiggyBank size={22} color={colors.secondary} />;
      case 'credit_card':
        return <CreditCard size={22} color={colors.danger} />;
      case 'cash':
        return <Briefcase size={22} color={colors.textPrimary} />;
      default:
        return <Landmark size={22} color={colors.primary} />;
    }
  };

  const handleDelete = () => {
    if (!id || deleteMutation.isPending) return;
    useToastStore.getState().showConfirm({
      title: 'Delete Account',
      message: `Are you sure you want to delete "${acc.name}"? Historical transactions will remain recorded.`,
      confirmText: 'DELETE',
      isDestructive: true,
      onConfirm: () => {
        deleteMutation.mutate(id, {
          onSuccess: () => {
            useToastStore.getState().showToast({
              type: 'success',
              title: 'Account Deleted',
              message: `"${acc.name}" was moved to trash.`,
            });
            router.back();
          },
          onError: (err: unknown) =>
            useToastStore.getState().showToast({
              type: 'error',
              title: 'Delete Failed',
              message: getErrorMessage(err, 'Failed to delete account.'),
            }),
        });
      },
    });
  };

  const handleEdit = () => {
    router.push({ pathname: '/modal/account-form', params: { id } });
  };

  return (
    <ModalSheet style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <HeaderTag label="ACCOUNT OVERVIEW" />
          <Text style={styles.headerTitle}>{acc.name}</Text>
        </View>
        <TouchableOpacity
          onPress={() => router.back()}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <X size={22} color={colors.textMuted} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: 80 + Math.max(insets.bottom, 16) },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        {/* Hero Card */}
        <Card style={styles.heroCard}>
          <View style={styles.heroHeader}>
            <View style={styles.iconBox}>{getAccountIcon(acc.type)}</View>
            <View style={styles.heroMeta}>
              <Text style={styles.accountTitle}>{acc.name}</Text>
              <Text style={styles.providerText}>
                {acc.institution_name || acc.provider || typeLabel}
                {acc.account_number ? ` • **** ${acc.account_number.slice(-4)}` : ''}
              </Text>
            </View>
            <View style={styles.typeBadge}>
              <Text style={styles.typeBadgeText}>{typeLabel}</Text>
            </View>
          </View>

          <View style={styles.balanceSection}>
            <Text style={styles.balanceLabel}>CURRENT BALANCE</Text>
            <Text style={[styles.balanceAmount, isNegative && styles.balanceNegative]}>
              {formatCurrency(balance, currency)}
            </Text>
          </View>

          {/* Status Tags */}
          <View style={styles.tagsRow}>
            <View style={styles.tagPill}>
              {acc.include_in_net_worth !== false ? (
                <ShieldCheck size={12} color={colors.income} />
              ) : (
                <ShieldAlert size={12} color={colors.textMuted} />
              )}
              <Text style={styles.tagText}>
                {acc.include_in_net_worth !== false ? 'NET WORTH' : 'EXCLUDED'}
              </Text>
            </View>

            <View
              style={[
                styles.tagPill,
                {
                  backgroundColor:
                    acc.is_active !== false ? `${colors.income}15` : `${colors.border}40`,
                },
              ]}
            >
              <Text
                style={[
                  styles.tagText,
                  { color: acc.is_active !== false ? colors.income : colors.textMuted },
                ]}
              >
                {acc.is_active !== false ? 'ACTIVE' : 'INACTIVE'}
              </Text>
            </View>
          </View>
        </Card>

        {/* Details Overview Card */}
        <Card style={styles.detailsCard}>
          <Text style={styles.sectionHeading}>ACCOUNT METADATA</Text>

          <View style={styles.infoRow}>
            <Text style={styles.infoKey}>Account Type</Text>
            <Text style={styles.infoVal}>{typeLabel}</Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoKey}>Provider / Institution</Text>
            <Text style={styles.infoVal}>{acc.institution_name || acc.provider || 'N/A'}</Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoKey}>Account Number</Text>
            <Text style={styles.infoVal}>{acc.account_number || 'N/A'}</Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoKey}>Base Currency</Text>
            <Text style={styles.infoVal}>{currency}</Text>
          </View>

          {acc.initial_balance != null && (
            <View style={styles.infoRow}>
              <Text style={styles.infoKey}>Initial Balance</Text>
              <Text style={styles.infoVal}>
                {formatCurrency(Number(acc.initial_balance), currency)}
              </Text>
            </View>
          )}

          {acc.notes ? (
            <View style={styles.notesBox}>
              <Text style={styles.infoKey}>Notes</Text>
              <Text style={styles.notesText}>{acc.notes}</Text>
            </View>
          ) : null}
        </Card>
      </ScrollView>

      {/* Pinned Bottom Action Bar */}
      <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom + 12, 20) }]}>
        <Button
          title="EDIT ACCOUNT"
          onPress={handleEdit}
          variant="primary"
          style={styles.flexBtn}
        />
        <Button
          title="DELETE ACCOUNT"
          onPress={handleDelete}
          variant="danger"
          loading={deleteMutation.isPending}
          style={styles.flexBtn}
        />
      </View>
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 2,
    borderBottomColor: colors.border,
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

  scrollContent: {
    padding: 16,
    paddingBottom: 100,
    gap: 12,
  },

  heroCard: {
    padding: 16,
    backgroundColor: colors.surface,
  },
  heroHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 2,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    backgroundColor: colors.surfaceElevated,
  },
  heroMeta: {
    flex: 1,
  },
  accountTitle: {
    ...typography.heading.card,
    color: colors.textPrimary,
  },
  providerText: {
    ...typography.monoPrimary.tiny,
    color: colors.textMuted,
    marginTop: 2,
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 2,
    backgroundColor: colors.primary,
  },
  typeBadgeText: {
    ...typography.monoPrimary.tiny,
    color: colors.textInverse,
    fontWeight: '700',
  },

  balanceSection: {
    marginTop: 18,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  balanceLabel: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.textMuted,
  },
  balanceAmount: {
    ...typography.monoPrimary.hero,
    fontSize: 26,
    color: colors.textPrimary,
    marginTop: 4,
  },
  balanceNegative: {
    color: colors.danger,
  },

  tagsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  tagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceElevated,
  },
  tagText: {
    ...typography.monoPrimary.tiny,
    color: colors.textPrimary,
  },

  detailsCard: {
    padding: 16,
    backgroundColor: colors.surface,
  },
  sectionHeading: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.textMuted,
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  infoKey: {
    ...typography.body.sm,
    color: colors.textMuted,
  },
  infoVal: {
    ...typography.monoPrimary.sm,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  notesBox: {
    marginTop: 12,
    paddingTop: 8,
  },
  notesText: {
    ...typography.body.sm,
    color: colors.textPrimary,
    marginTop: 4,
    lineHeight: 20,
  },

  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    gap: 10,
    padding: 16,
    paddingBottom: 24,
    backgroundColor: colors.surface,
    borderTopWidth: 2,
    borderTopColor: colors.borderStrong,
  },
  flexBtn: {
    flex: 1,
  },
});
