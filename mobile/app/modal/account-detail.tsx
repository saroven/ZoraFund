import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useNetworkStore } from '../../src/store/networkStore';
import {
  X,
  Landmark,
  CreditCard,
  PiggyBank,
  Briefcase,
  ShieldCheck,
  ShieldAlert,
  ArrowRightLeft,
  Edit2,
  Trash2,
  Scale,
} from 'lucide-react-native';
import { useAccount, useDeleteAccount } from '../../src/api/hooks/useAccounts';
import type { Account } from '../../src/api/client';
import { Card } from '../../src/components/ui/Card';
import { MoneyText } from '../../src/components/ui/MoneyText';
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { ErrorState } from '../../src/components/ui/QueryState';
import { Skeleton } from '../../src/components/ui/Skeleton';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../src/theme/useTheme';
import { useTranslation } from '../../src/store/languageStore';
import { typography } from '../../src/theme/typography';
import { useToastStore } from '../../src/store/toastStore';
import { getErrorMessage } from '../../src/utils/errorMessage';

export default function AccountDetailModal() {
  const router = useRouter();
  const isOffline = useNetworkStore((state) => !state.isConnected);
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();

  const { data: account, isLoading, isError, error, refetch } = useAccount(id);
  const deleteMutation = useDeleteAccount();

  if (isLoading) {
    return (
      <ModalSheet style={[styles.container, { backgroundColor: colors.background }]}>
        <Skeleton.Detail rows={3} />
      </ModalSheet>
    );
  }

  if (isError || !account) {
    return (
      <ModalSheet style={[styles.container, { backgroundColor: colors.background }]}>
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
  const currency = acc.currency || 'BDT';

  const typeLabel =
    acc.type === 'credit_card'
      ? 'Credit Card'
      : acc.type === 'wallet'
      ? 'Digital Wallet'
      : acc.type === 'cash'
      ? 'Cash'
      : 'Bank Account';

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
      title: 'Move Account to Trash',
      message: `Move "${acc.name}" to trash? Historical transactions will remain preserved in your ledger.`,
      confirmText: 'Move to Trash',
      isDestructive: true,
      onConfirm: () => {
        deleteMutation.mutate(id, {
          onSuccess: () => {
            useToastStore.getState().showToast({
              type: 'success',
              title: 'Account Moved to Trash',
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

  const handleTransfer = () => {
    router.push({
      pathname: '/modal/account-transfer',
      params: { from_account_id: id },
    });
  };

  return (
    <ModalSheet style={[styles.container, { backgroundColor: colors.background }]}>
      {/* ── Header ────────────────────────────────────────────────────── */}
      <View style={[styles.header, { borderBottomColor: colors.borderSubtle }]}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>{useTranslation().t('detail.account')}</Text>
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
            accessibilityLabel="Edit account"
          >
            <Edit2 size={13} color={colors.textPrimary} />
            <Text style={[styles.editBtnText, { color: colors.textPrimary }]}>{useTranslation().t('common.edit')}</Text>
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
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom + 24, 36) },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        {/* ── Hero Balance Section ────────────────────────────────────── */}
        <View style={styles.heroSection}>
          <View style={[styles.iconBox, { backgroundColor: colors.surfaceElevated, borderColor: colors.borderSubtle }]}>
            {getAccountIcon(acc.type)}
          </View>

          <Text style={[styles.accountName, { color: colors.textPrimary }]}>{acc.name}</Text>
          <Text style={[styles.institutionText, { color: colors.textSecondary }]}>
            {acc.institution_name || acc.provider || typeLabel}
            {acc.account_number ? ` • **** ${acc.account_number.slice(-4)}` : ''}
          </Text>

          <MoneyText
            value={balance}
            currency={currency}
            variant="hero"
            tone={isNegative ? 'expense' : 'neutral'}
            showSign={isNegative}
          />

          <View style={styles.badgeRow}>
            <View
              style={[
                styles.tagPill,
                {
                  borderColor: colors.borderSubtle,
                  backgroundColor: colors.surfaceElevated,
                },
              ]}
            >
              {acc.include_in_net_worth !== false ? (
                <ShieldCheck size={12} color={colors.primary} />
              ) : (
                <ShieldAlert size={12} color={colors.textMuted} />
              )}
              <Text
                style={[
                  styles.tagText,
                  { color: acc.include_in_net_worth !== false ? colors.textPrimary : colors.textMuted },
                ]}
              >
                {acc.include_in_net_worth !== false ? 'In Net Worth' : 'Excluded from Net Worth'}
              </Text>
            </View>

            <View
              style={[
                styles.tagPill,
                {
                  borderColor: acc.is_active !== false ? `${colors.income}40` : colors.borderSubtle,
                  backgroundColor: acc.is_active !== false ? `${colors.income}15` : colors.surfaceDeep,
                },
              ]}
            >
              <Text
                style={[
                  styles.tagText,
                  { color: acc.is_active !== false ? colors.income : colors.textMuted },
                ]}
              >
                {acc.is_active !== false ? 'Active' : 'Inactive'}
              </Text>
            </View>
          </View>
        </View>

        {/* ── Transfer Quick Action ───────────────────────────────────── */}
        <TouchableOpacity
          style={[styles.transferActionBtn, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}
          onPress={handleTransfer}
          activeOpacity={0.75}
          accessibilityRole="button"
          accessibilityLabel="Transfer funds from this account"
        >
          <View style={styles.transferActionLeft}>
            <View style={[styles.transferIconCircle, { backgroundColor: colors.surfaceElevated }]}>
              <ArrowRightLeft size={16} color={colors.primary} />
            </View>
            <View>
              <Text style={[styles.transferActionTitle, { color: colors.textPrimary }]}>Transfer Funds</Text>
              <Text style={[styles.transferActionSub, { color: colors.textMuted }]}>Move money to or from another account</Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* ── Reconcile Quick Action ──────────────────────────────────── */}
        <TouchableOpacity
          style={[styles.transferActionBtn, { backgroundColor: colors.surface, borderColor: colors.borderSubtle, marginTop: 8 }]}
          onPress={() => {
            router.back();
            router.push({ pathname: '/modal/reconcile-account', params: { id: acc.id } });
          }}
          activeOpacity={0.75}
          accessibilityRole="button"
          accessibilityLabel="Reconcile account balance against statement"
        >
          <View style={styles.transferActionLeft}>
            <View style={[styles.transferIconCircle, { backgroundColor: colors.surfaceElevated }]}>
              <Scale size={16} color={colors.secondary} />
            </View>
            <View>
              <Text style={[styles.transferActionTitle, { color: colors.textPrimary }]}>Reconcile Balance</Text>
              <Text style={[styles.transferActionSub, { color: colors.textMuted }]}>Audit balance against bank statement</Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* ── Metadata Details Shelf ──────────────────────────────────── */}
        <Card style={[styles.detailsCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
          <Text style={[styles.sectionHeading, { color: colors.textSecondary }]}>Account Details</Text>

          <View style={styles.infoRow}>
            <Text style={[styles.infoKey, { color: colors.textMuted }]}>Account Type</Text>
            <Text style={[styles.infoVal, { color: colors.textPrimary }]}>{typeLabel}</Text>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />

          <View style={styles.infoRow}>
            <Text style={[styles.infoKey, { color: colors.textMuted }]}>Institution / Provider</Text>
            <Text style={[styles.infoVal, { color: colors.textPrimary }]}>
              {acc.institution_name || acc.provider || 'Not specified'}
            </Text>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />

          <View style={styles.infoRow}>
            <Text style={[styles.infoKey, { color: colors.textMuted }]}>Account Number</Text>
            <Text style={[styles.infoVal, { color: colors.textPrimary }]}>
              {acc.account_number ? `**** ${acc.account_number.slice(-4)}` : 'N/A'}
            </Text>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />

          <View style={styles.infoRow}>
            <Text style={[styles.infoKey, { color: colors.textMuted }]}>Currency</Text>
            <Text style={[styles.infoVal, { color: colors.textPrimary }]}>{currency}</Text>
          </View>

          {acc.initial_balance != null && (
            <>
              <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />
              <View style={styles.infoRow}>
                <Text style={[styles.infoKey, { color: colors.textMuted }]}>Opening Balance</Text>
                <MoneyText
                  value={Number(acc.initial_balance)}
                  currency={currency}
                  variant="sm"
                  tone="neutral"
                />
              </View>
            </>
          )}

          {acc.notes ? (
            <>
              <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />
              <View style={styles.notesBox}>
                <Text style={[styles.infoKey, { color: colors.textMuted }]}>Notes</Text>
                <Text style={[styles.notesText, { color: colors.textSecondary }]}>{acc.notes}</Text>
              </View>
            </>
          ) : null}
        </Card>

        {/* ── Destructive Action ──────────────────────────────────────── */}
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
          accessibilityLabel="Move account to trash"
        >
          <Trash2 size={15} color={colors.danger} />
          <Text style={[styles.deleteBtnText, { color: colors.danger }]}>
            {deleteMutation.isPending
              ? 'Moving to Trash...'
              : isOffline
              ? 'Needs a Connection'
              : 'Move Account to Trash'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </ModalSheet>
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
    gap: 16,
  },
  heroSection: {
    alignItems: 'center',
    paddingVertical: 16,
    gap: 6,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  accountName: {
    ...typography.heading.sm,
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  institutionText: {
    ...typography.body.sm,
    fontSize: 13,
    marginBottom: 4,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  tagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  tagText: {
    ...typography.body.xs,
    fontSize: 11,
    fontWeight: '600',
  },
  transferActionBtn: {
    padding: 14,
    borderRadius: 8,
    borderWidth: 1,
  },
  transferActionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  transferIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  transferActionTitle: {
    ...typography.body.md,
    fontWeight: '600',
    fontSize: 14,
  },
  transferActionSub: {
    ...typography.body.xs,
    fontSize: 12,
    marginTop: 1,
  },
  detailsCard: {
    padding: 16,
    borderRadius: 8,
  },
  sectionHeading: {
    ...typography.heading.sm,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 3,
  },
  infoKey: {
    ...typography.body.sm,
    fontSize: 13,
  },
  infoVal: {
    ...typography.body.sm,
    fontSize: 13,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    marginVertical: 10,
  },
  notesBox: {
    gap: 4,
  },
  notesText: {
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
