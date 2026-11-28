import { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Landmark, Wallet, Banknote, CreditCard } from 'lucide-react-native';
import { useCreateAccount } from '../../src/api/hooks/useAccounts';
import type { Schemas } from '../../src/api/client';
import { useAuthStore } from '../../src/store/authStore';
import { Input } from '../../src/components/ui/Input';
import { AmountInput } from '../../src/components/ui/AmountInput';
import { Button } from '../../src/components/ui/Button';
import { FormModalShell } from '../../src/components/ui/FormModalShell';
import { useTheme } from '../../src/theme/useTheme';
import { useTranslation } from '../../src/store/languageStore';
import { typography } from '../../src/theme/typography';
import { getErrorMessage } from '../../src/utils/errorMessage';
import { validateAmountText, parseValidatedAmount } from '../../src/utils/moneyValidation';
import { usePendingSelectionStore } from '../../src/store/pendingSelectionStore';
import { useToastStore } from '../../src/store/toastStore';

const QUICK_TYPES = [
  { label: 'Bank', value: 'bank', Icon: Landmark },
  { label: 'Wallet', value: 'wallet', Icon: Wallet },
  { label: 'Cash', value: 'cash', Icon: Banknote },
  { label: 'Card', value: 'credit_card', Icon: CreditCard },
] as const;

export default function AccountQuickAddModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { t } = useTranslation();
  const user = useAuthStore((state) => state.user);
  const createMutation = useCreateAccount();

  const [name, setName] = useState('');
  const [type, setType] = useState<string>('bank');
  const [balance, setBalance] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const currency = user?.currency ?? 'BDT';

  const handleSave = () => {
    if (createMutation.isPending) return;
    if (!name.trim()) {
      setFormError('Give the account a name.');
      return;
    }
    let opening = 0;
    if (balance.trim()) {
      const err = validateAmountText(balance, { label: 'Opening balance', min: -999999999, max: 999999999 });
      if (err) {
        setFormError(err);
        return;
      }
      opening = parseValidatedAmount(balance) ?? 0;
    }
    setFormError(null);
    createMutation.mutate(
      {
        name: name.trim(),
        type: type as Schemas['StoreAccountRequest']['type'],
        currency,
        initial_balance: opening,
        include_in_net_worth: true,
      },
      {
        onSuccess: (res) => {
          const createdId = (res as unknown as { data?: { id?: string } })?.data?.id;
          if (createdId) {
            usePendingSelectionStore.getState().stageAccount(createdId);
          }
          useToastStore.getState().showToast({
            type: 'success',
            title: 'Account Added',
            message: `"${name.trim()}" is ready to use.`,
          });
          router.back();
        },
        onError: (err: unknown) =>
          setFormError(getErrorMessage(err, 'Failed to create account.')),
      }
    );
  };

  return (
    <FormModalShell
      title={t('form.account.quickTitle')}
      subtitle={t('form.account.quickSubtitle')}
      onClose={() => router.back()}
      insetsBottom={insets.bottom}
    >
      <Text style={[styles.label, { color: colors.textSecondary }]}>{t('form.account.quickType')}</Text>
      <View style={styles.typeRow}>
        {QUICK_TYPES.map(({ label, value, Icon }) => {
          const selected = type === value;
          return (
            <TouchableOpacity
              key={value}
              style={[
                styles.typeChip,
                {
                  borderColor: selected ? colors.primary : colors.borderSubtle,
                  backgroundColor: selected ? `${colors.primary}15` : colors.surface,
                },
              ]}
              onPress={() => setType(value)}
              activeOpacity={0.8}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              accessibilityLabel={label}
            >
              <Icon size={15} color={selected ? colors.primary : colors.textMuted} />
              <Text style={[styles.typeChipText, { color: selected ? colors.textPrimary : colors.textMuted }]}>
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Input
        label="Account Name"
        placeholder="e.g. City Bank Salary"
        value={name}
        onChangeText={(t) => { setName(t); setFormError(null); }}
        maxLength={255}
      />

      <AmountInput
        label={`Opening Balance (${currency})`}
        currency={currency}
        value={balance}
        onChangeAmount={(t) => { setBalance(t); setFormError(null); }}
        placeholder="0.00"
      />

      {formError ? (
        <View style={[styles.errorBanner, { backgroundColor: `${colors.danger}15`, borderColor: `${colors.danger}40` }]}>
          <Text style={[styles.errorText, { color: colors.danger }]}>{formError}</Text>
        </View>
      ) : null}

      <View style={styles.actions}>
        <Button
          title={t('form.account.addAccountBtn')}
          onPress={handleSave}
          loading={createMutation.isPending}
        />
        <Button
          title={t('form.account.fullFormBtn')}
          variant="outline"
          onPress={() => router.replace('/modal/account-form')}
        />
        <Button title={t('common.cancel')} variant="ghost" onPress={() => router.back()} />
      </View>
    </FormModalShell>
  );
}

const styles = StyleSheet.create({
  label: {
    ...typography.body.sm,
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 8,
  },
  typeRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 4,
  },
  typeChip: {
    flex: 1,
    flexDirection: 'column',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 10,
    borderRadius: 6,
    borderWidth: 1,
  },
  typeChipText: {
    ...typography.body.xs,
    fontSize: 11,
    fontWeight: '600',
  },
  errorBanner: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    marginTop: 12,
  },
  errorText: {
    ...typography.body.xs,
    fontSize: 12,
    textAlign: 'center',
  },
  actions: {
    gap: 10,
    marginTop: 8,
  },
});
