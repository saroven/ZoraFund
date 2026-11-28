import { useState, useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Switch } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Trash2, ChevronDown, ChevronUp } from 'lucide-react-native';
import { useAccounts, useCreateAccount, useUpdateAccount, useDeleteAccount } from '../../src/api/hooks/useAccounts';
import type { Schemas } from '../../src/api/client';
import { useAuthStore } from '../../src/store/authStore';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { FormModalShell } from '../../src/components/ui/FormModalShell';
import { useTheme } from '../../src/theme/useTheme';
import { useTranslation } from '../../src/store/languageStore';
import { typography } from '../../src/theme/typography';
import { getErrorMessage } from '../../src/utils/errorMessage';
import { validateAmountText, parseValidatedAmount } from '../../src/utils/moneyValidation';
import { usePendingSelectionStore } from '../../src/store/pendingSelectionStore';
import { useToastStore } from '../../src/store/toastStore';

type AccountType = 'bank' | 'wallet' | 'cash' | 'credit_card' | 'investment' | 'other' | string;

const ACCOUNT_TYPES: Array<{ label: string; value: AccountType }> = [
  { label: 'Bank Account', value: 'bank' },
  { label: 'Digital Wallet', value: 'wallet' },
  { label: 'Cash Reserve', value: 'cash' },
  { label: 'Credit Card', value: 'credit_card' },
  { label: 'Investment', value: 'investment' },
  { label: 'Other', value: 'other' },
];

export default function AccountFormModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = Boolean(id);
  const [showMoreOptions, setShowMoreOptions] = useState(false);

  const user = useAuthStore((state) => state.user);
  const { data: accountsData, isLoading: accountsLoading } = useAccounts();
  const accounts = Array.isArray(accountsData?.accounts) ? accountsData.accounts : [];
  const existing = accounts.find((a) => a.id === id);

  const [name, setName] = useState(existing?.name ?? '');
  const [type, setType] = useState<AccountType>((existing?.type as AccountType) ?? 'bank');
  const [initialBalance, setInitialBalance] = useState(
    existing?.initial_balance != null
      ? String(existing.initial_balance)
      : existing?.balance != null
      ? String(existing.balance)
      : ''
  );
  const [currency, setCurrency] = useState(existing?.currency ?? user?.currency ?? 'USD');
  const [institution, setInstitution] = useState(existing?.institution_name ?? '');
  const [accountNumberMasked, setAccountNumberMasked] = useState(existing?.account_number ?? '');
  const [includeInNetWorth, setIncludeInNetWorth] = useState(existing?.include_in_net_worth ?? true);
  const [notes, setNotes] = useState(existing?.notes ?? '');

  const [errors, setErrors] = useState<{ name?: string; initialBalance?: string }>({});

  const createAccountMutation = useCreateAccount();
  const updateAccountMutation = useUpdateAccount();
  const deleteAccountMutation = useDeleteAccount();

  useEffect(() => {
    if (existing) {
      setName(existing.name ?? '');
      setType((existing.type as AccountType) ?? 'bank');
      setCurrency(existing.currency ?? user?.currency ?? 'USD');
      setInstitution(existing.institution_name ?? '');
      setAccountNumberMasked(existing.account_number ?? '');
      setIncludeInNetWorth(existing.include_in_net_worth ?? true);
      setNotes(existing.notes ?? '');
    }
  }, [existing, user?.currency]);

  const validate = (): boolean => {
    const nextErrors: typeof errors = {};
    if (!name.trim()) nextErrors.name = 'Account name is required.';

    if (!isEdit && initialBalance.trim()) {
      const err = validateAmountText(initialBalance, {
        label: 'Initial balance',
        min: -999999999,
        max: 999999999,
      });
      if (err) nextErrors.initialBalance = err;
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSave = () => {
    if (!validate()) return;

    if (isEdit && id) {
      updateAccountMutation.mutate(
        {
          id,
          payload: {
            name: name.trim(),
            type: type as Schemas['UpdateAccountRequest']['type'],
            institution_name: institution.trim() || undefined,
          },
        },
        {
          onSuccess: () => {
            useToastStore.getState().showToast({
              type: 'success',
              title: 'Account Updated',
              message: `"${name.trim()}" was updated successfully.`,
            });
            router.back();
          },
          onError: (err: unknown) =>
            useToastStore.getState().showToast({
              type: 'error',
              title: 'Update Failed',
              message: getErrorMessage(err, 'Failed to update account.'),
            }),
        }
      );
    } else {
      const parsedBalance = initialBalance.trim() ? parseValidatedAmount(initialBalance) ?? 0 : 0;
      createAccountMutation.mutate(
        {
          name: name.trim(),
          type: type as Schemas['StoreAccountRequest']['type'],
          currency: currency.trim() || 'USD',
          initial_balance: parsedBalance,
          provider: institution.trim() || undefined,
          account_number: accountNumberMasked.trim() || undefined,
          include_in_net_worth: includeInNetWorth,
          notes: notes.trim() || undefined,
        },
        {
          onSuccess: (res) => {
            const createdId = (res as unknown as { data?: { id?: string } })?.data?.id;
            if (createdId) {
              usePendingSelectionStore.getState().stageAccount(createdId);
            }
            useToastStore.getState().showToast({
              type: 'success',
              title: 'Account Created',
              message: `"${name.trim()}" was added to balance sheet.`,
            });
            router.back();
          },
          onError: (err: unknown) =>
            useToastStore.getState().showToast({
              type: 'error',
              title: 'Creation Failed',
              message: getErrorMessage(err, 'Failed to create account.'),
            }),
        }
      );
    }
  };

  const handleDelete = () => {
    if (!id) return;
    useToastStore.getState().showConfirm({
      title: 'Move to Trash',
      message: `Move "${existing?.name || 'this account'}" to trash? Associated ledger transactions remain preserved.`,
      confirmText: 'Move to Trash',
      isDestructive: true,
      onConfirm: () => {
        deleteAccountMutation.mutate(id, {
          onSuccess: () => {
            useToastStore.getState().showToast({
              type: 'success',
              title: 'Account Moved to Trash',
              message: 'Account moved to trash.',
            });
            router.back();
          },
          onError: (err: unknown) =>
            useToastStore.getState().showToast({
              type: 'error',
              title: 'Deletion Failed',
              message: getErrorMessage(err, 'Failed to trash account.'),
            }),
        });
      },
    });
  };

  const isPending = createAccountMutation.isPending || updateAccountMutation.isPending;

  return (
    <FormModalShell
      title={isEdit ? t('form.account.editTitle') : t('form.account.newTitle')}
      subtitle={t('form.account.subtitle')}
      onClose={() => router.back()}
      isLoading={isEdit && accountsLoading && !existing}
      loadingText={t('common.loading')}
      insetsBottom={insets.bottom}
    >
            <Input
              label={t('form.account.name')}
              placeholder="e.g. Chase Total Checking, Main Vault"
              value={name}
              onChangeText={(v) => {
                setName(v);
                if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
              }}
              error={errors.name}
              autoFocus={!isEdit}
            />

            {/* Account Type Selector */}
            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>{t('form.account.type')}</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.typePillRow}
            >
              {ACCOUNT_TYPES.map((t) => {
                const isSelected = type === t.value;
                return (
                  <TouchableOpacity
                    key={t.value}
                    style={[
                      styles.typePill,
                      {
                        backgroundColor: isSelected ? `${colors.primary}15` : colors.surface,
                        borderColor: isSelected ? colors.primary : colors.borderSubtle,
                      },
                    ]}
                    onPress={() => setType(t.value)}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.typePillText,
                        { color: isSelected ? colors.textPrimary : colors.textSecondary },
                        isSelected && { fontWeight: '700' },
                      ]}
                    >
                      {t.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {!isEdit && (
              <View style={{ marginTop: 8 }}>
                <Input
                  label={t('form.account.openingBalance')}
                  placeholder="0.00"
                  value={initialBalance}
                  onChangeText={(v) => {
                    setInitialBalance(v);
                    if (errors.initialBalance) setErrors((prev) => ({ ...prev, initialBalance: undefined }));
                  }}
                  error={errors.initialBalance}
                  keyboardType="decimal-pad"
                />
              </View>
            )}

            <TouchableOpacity
              style={[styles.moreToggle, { borderColor: colors.borderSubtle, backgroundColor: colors.surface }]}
              onPress={() => setShowMoreOptions((prev) => !prev)}
              activeOpacity={0.7}
            >
              {showMoreOptions ? (
                <ChevronUp size={15} color={colors.primary} />
              ) : (
                <ChevronDown size={15} color={colors.primary} />
              )}
              <Text style={[styles.moreToggleText, { color: colors.primary }]}>
                {showMoreOptions ? t('common.hideMoreOptions') : t('form.account.moreOptions')}
              </Text>
            </TouchableOpacity>

            {showMoreOptions && (
              <>
                <View style={{ marginTop: 12 }}>
                  <Input
                    label={t('form.account.institution')}
                    placeholder="e.g. JPMorgan Chase, Standard Chartered"
                    value={institution}
                    onChangeText={setInstitution}
                  />
                </View>

                <View style={{ marginTop: 12 }}>
                  <Input
                    label={t('form.account.maskedNumber')}
                    placeholder="e.g. 4821"
                    value={accountNumberMasked}
                    onChangeText={setAccountNumberMasked}
                    maxLength={8}
                  />
                </View>

                {/* Net Worth Inclusion Switch */}
                <View style={[styles.switchRow, { borderBottomColor: colors.borderSubtle }]}>
                  <View style={styles.switchInfo}>
                    <Text style={[styles.switchTitle, { color: colors.textPrimary }]}>
                      {t('form.account.includeNetWorth')}
                    </Text>
                    <Text style={[styles.switchSubtitle, { color: colors.textSecondary }]}>
                      {t('form.account.includeNetWorthDesc')}
                    </Text>
                  </View>
                  <Switch
                    value={includeInNetWorth}
                    onValueChange={setIncludeInNetWorth}
                    trackColor={{ false: colors.surfaceElevated, true: colors.primary }}
                    thumbColor={colors.white}
                  />
                </View>

                <View style={{ marginTop: 12 }}>
                  <Input
                    label={t('common.notesOptional')}
                    placeholder="Internal account notes"
                    value={notes}
                    onChangeText={setNotes}
                  />
                </View>
              </>
            )}

            {/* Actions */}
            <View style={styles.buttonStack}>
              <Button
                title={isEdit ? t('form.account.saveBtn') : t('form.account.createBtn')}
                onPress={handleSave}
                loading={isPending}
                disabled={isPending}
                variant="primary"
              />

              {isEdit && (
                <TouchableOpacity
                  style={[
                    styles.deleteBtn,
                    { borderColor: `${colors.danger}30`, backgroundColor: `${colors.danger}0A` },
                    deleteAccountMutation.isPending && { opacity: 0.5 },
                  ]}
                  onPress={handleDelete}
                  disabled={deleteAccountMutation.isPending}
                  activeOpacity={0.7}
                >
                  <Trash2 size={15} color={colors.danger} />
                  <Text style={[styles.deleteBtnText, { color: colors.danger }]}>
                    {deleteAccountMutation.isPending ? t('common.loading') : t('form.account.moveToTrash')}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
    </FormModalShell>
  );
}

const styles = StyleSheet.create({
  fieldLabel: {
    ...typography.body.xs,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 14,
    marginBottom: 8,
  },
  moreToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 6,
    borderWidth: 1,
    marginTop: 14,
  },
  moreToggleText: {
    ...typography.body.sm,
    fontSize: 12,
    fontWeight: '600',
  },
  typePillRow: {
    flexDirection: 'row',
    gap: 8,
    paddingBottom: 4,
  },
  typePill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
  },
  typePillText: {
    ...typography.body.xs,
    fontSize: 12,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    marginTop: 8,
  },
  switchInfo: {
    flex: 1,
    paddingRight: 14,
  },
  switchTitle: {
    ...typography.body.sm,
    fontSize: 13,
    fontWeight: '600',
  },
  switchSubtitle: {
    ...typography.body.xs,
    fontSize: 12,
    lineHeight: 16,
    marginTop: 2,
  },
  buttonStack: {
    marginTop: 24,
    gap: 12,
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 8,
    borderWidth: 1,
  },
  deleteBtnText: {
    ...typography.body.sm,
    fontSize: 13,
    fontWeight: '600',
  },
});
