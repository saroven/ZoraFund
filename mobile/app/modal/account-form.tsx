import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Switch,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X, Trash2 } from 'lucide-react-native';
import { useAccounts, useCreateAccount, useUpdateAccount, useDeleteAccount } from '../../src/api/hooks/useAccounts';
import type { Schemas } from '../../src/api/client';
import { useAuthStore } from '../../src/store/authStore';
import { Input } from '../../src/components/ui/Input';
import { HeaderTag } from '../../src/components/ui/HeaderTag';
import { Button } from '../../src/components/ui/Button';
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { colors } from '../../src/theme/colors';
import { typography } from '../../src/theme/typography';
import { getErrorMessage } from '../../src/utils/errorMessage';
import { validateAmountText, parseValidatedAmount } from '../../src/utils/moneyValidation';
import { useToastStore } from '../../src/store/toastStore';

type AccountType = 'bank' | 'wallet' | 'cash' | 'credit_card' | string;

const ACCOUNT_TYPES: Array<{ label: string; value: AccountType }> = [
  { label: 'BANK', value: 'bank' },
  { label: 'DIGITAL WALLET', value: 'wallet' },
  { label: 'CASH RESERVE', value: 'cash' },
  { label: 'CREDIT CARD', value: 'credit_card' },
  { label: 'INVESTMENT', value: 'investment' },
  { label: 'OTHER', value: 'other' },
];

export default function AccountFormModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = Boolean(id);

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
  const [institutionName, setInstitutionName] = useState(
    existing?.provider ?? existing?.institution_name ?? ''
  );
  const [accountNumber, setAccountNumber] = useState(existing?.account_number ?? '');
  const [includeInNetWorth, setIncludeInNetWorth] = useState(existing?.include_in_net_worth ?? true);
  const [isActive, setIsActive] = useState(existing?.is_active ?? true);
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [errors, setErrors] = useState<{ name?: string; initialBalance?: string }>({});

  useEffect(() => {
    if (existing) {
      setName(existing.name ?? '');
      if (existing.type) setType(existing.type);
      if (existing.initial_balance != null) {
        setInitialBalance(String(existing.initial_balance));
      } else if (existing.balance != null) {
        setInitialBalance(String(existing.balance));
      }
      setInstitutionName(existing?.provider ?? existing?.institution_name ?? '');
      setAccountNumber(existing?.account_number ?? '');
      setIncludeInNetWorth(existing?.include_in_net_worth ?? true);
      setIsActive(existing?.is_active ?? true);
      setNotes(existing?.notes ?? '');
    }
  }, [existing]);

  const createMutation = useCreateAccount();
  const updateMutation = useUpdateAccount();
  const deleteMutation = useDeleteAccount();
  const isPending = createMutation.isPending || updateMutation.isPending || deleteMutation.isPending;

  const validate = () => {
    const newErrors: { name?: string; initialBalance?: string } = {};
    if (!name.trim()) {
      newErrors.name = 'Account name is required.';
    }
    if (!isEdit) {
      // Backend StoreAccountRequest: initial_balance min:0.
      const balanceErr = validateAmountText(initialBalance, { label: 'Initial balance', min: 0 });
      if (balanceErr) newErrors.initialBalance = balanceErr;
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (isPending) return;
    if (!validate()) return;

    if (!isEdit) {
      const balanceNum = parseValidatedAmount(initialBalance);

      createMutation.mutate(
        {
          name: name.trim(),
          type: type as Schemas['StoreAccountRequest']['type'],
          balance: balanceNum,
          initial_balance: balanceNum,
          currency: existing?.currency ?? user?.currency ?? 'BDT',
          provider: institutionName.trim() || undefined,
          institution_name: institutionName.trim() || undefined,
          account_number: accountNumber.trim() || undefined,
          include_in_net_worth: includeInNetWorth,
          is_active: isActive,
          notes: notes.trim() || undefined,
        } as Schemas['StoreAccountRequest'],
        {
          onSuccess: () => router.back(),
          onError: (err: unknown) => Alert.alert('Error', getErrorMessage(err, 'Failed to create account.')),
        }
      );
    } else if (id) {
      updateMutation.mutate(
        {
          id,
          payload: {
            name: name.trim(),
            type: type as Schemas['UpdateAccountRequest']['type'],
            provider: institutionName.trim() || undefined,
            institution_name: institutionName.trim() || undefined,
            account_number: accountNumber.trim() || undefined,
            include_in_net_worth: includeInNetWorth,
            is_active: isActive,
            notes: notes.trim() || undefined,
          } as Schemas['UpdateAccountRequest'],
        },
        {
          onSuccess: () => router.back(),
          onError: (err: unknown) => Alert.alert('Error', getErrorMessage(err, 'Failed to update account.')),
        }
      );
    }
  };

  const handleDelete = () => {
    if (!id || isPending) return;
    useToastStore.getState().showConfirm({
      title: 'Delete Account',
      message: 'Are you sure you want to delete this account? All associated transaction records will be preserved.',
      confirmText: 'DELETE',
      isDestructive: true,
      onConfirm: () => {
        deleteMutation.mutate(id, {
          onSuccess: () => {
            useToastStore.getState().showToast({
              type: 'success',
              title: 'Account Deleted',
              message: 'Account was moved to trash.',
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

  return (
    <ModalSheet style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}
        style={{ flex: 1 }}
      >
        <View style={styles.header}>
          <View>
            <HeaderTag label={isEdit ? 'EDIT ACCOUNT' : 'NEW ACCOUNT'} />
            <Text style={styles.headerTitle}>{isEdit ? 'Edit Account' : 'Add New Account'}</Text>
          </View>
          <TouchableOpacity
            onPress={() => router.back()}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel="Close modal"
          >
            <X size={22} color={colors.textMuted} />
          </TouchableOpacity>
        </View>

        {isEdit && accountsLoading && !existing ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loadingText}>LOADING ACCOUNT...</Text>
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={[
              styles.form,
              { paddingBottom: Math.max(insets.bottom + 20, 32) },
            ]}
            keyboardShouldPersistTaps="handled"
          >
            <Input
              label="Account Name"
              placeholder="e.g. Main Checking, Savings, Cash"
              value={name}
              onChangeText={(v) => {
                setName(v);
                if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
              }}
              error={errors.name}
              autoFocus={!isEdit}
            />

        <Text style={styles.label}>Account Type</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.typePillRow}>
          {ACCOUNT_TYPES.map((t) => {
            const isSelected = type === t.value;
            return (
              <TouchableOpacity
                key={t.value}
                style={[styles.typePill, isSelected && styles.typePillActive]}
                onPress={() => setType(t.value)}
              >
                <Text style={[styles.typePillText, isSelected && styles.typePillTextActive]}>
                  {t.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {!isEdit && (
          <Input
            label="Initial Balance"
            placeholder="0.00"
            value={initialBalance}
            onChangeText={(v) => {
              setInitialBalance(v);
              if (errors.initialBalance) setErrors((prev) => ({ ...prev, initialBalance: undefined }));
            }}
            error={errors.initialBalance}
            keyboardType="decimal-pad"
          />
        )}

        <Input
          label="Provider / Bank Name (optional)"
          placeholder="e.g. Dutch-Bangla Bank, bKash, Chase"
          value={institutionName}
          onChangeText={setInstitutionName}
        />

        <Input
          label="Account Number (optional)"
          placeholder="e.g. **** 1234"
          value={accountNumber}
          onChangeText={setAccountNumber}
        />

        <Input
          label="Notes (optional)"
          placeholder="Add any extra notes or memo..."
          value={notes}
          onChangeText={setNotes}
          multiline
          numberOfLines={3}
        />

        {/* Toggle Switches */}
        <View style={styles.switchRow}>
          <View style={styles.switchInfo}>
            <Text style={styles.switchTitle}>Include in Net Worth</Text>
            <Text style={styles.switchSubtitle}>Include this account balance in net worth total</Text>
          </View>
          <Switch
            value={includeInNetWorth}
            onValueChange={setIncludeInNetWorth}
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor={colors.white}
          />
        </View>

        <View style={styles.switchRow}>
          <View style={styles.switchInfo}>
            <Text style={styles.switchTitle}>Active Status</Text>
            <Text style={styles.switchSubtitle}>Account is active for transaction entries</Text>
          </View>
          <Switch
            value={isActive}
            onValueChange={setIsActive}
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor={colors.white}
          />
        </View>

        <View style={styles.buttonStack}>
          <Button
            title={isEdit ? 'UPDATE ACCOUNT' : 'CREATE ACCOUNT'}
            onPress={handleSubmit}
            loading={isPending}
          />

          {isEdit && (
            <TouchableOpacity
              style={[styles.deleteBtn, isPending && { opacity: 0.5 }]}
              onPress={handleDelete}
              disabled={isPending}
            >
              <Trash2 size={16} color={colors.danger} />
              <Text style={styles.deleteBtnText}>DELETE ACCOUNT</Text>
            </TouchableOpacity>
          )}

          <Button title="CANCEL" variant="outline" onPress={() => router.back()} />
        </View>
      </ScrollView>
      )}
    </KeyboardAvoidingView>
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
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    gap: 12,
  },
  loadingText: {
    ...typography.monoPrimary.sm,
    color: colors.textMuted,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 16,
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
  form: {
    padding: 20,
    paddingBottom: 60,
  },
  label: {
    ...typography.monoPrimary.label,
    fontSize: 11,
    color: colors.textSecondary,
    marginBottom: 8,
    marginTop: 4,
  },
  typePillRow: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  typePill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 2,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: 8,
  },
  typePillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  typePillText: {
    ...typography.monoPrimary.label,
    fontSize: 11,
    color: colors.textMuted,
  },
  typePillTextActive: {
    color: colors.white,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    marginBottom: 8,
  },
  switchInfo: {
    flex: 1,
    paddingRight: 12,
  },
  switchTitle: {
    ...typography.monoPrimary.label,
    fontSize: 12,
    color: colors.textPrimary,
  },
  switchSubtitle: {
    ...typography.body.sm,
    color: colors.textMuted,
    marginTop: 2,
  },
  buttonStack: {
    marginTop: 20,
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

