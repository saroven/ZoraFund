import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { X, Trash2 } from 'lucide-react-native';
import { useAccounts, useCreateAccount, useUpdateAccount, useDeleteAccount } from '../../src/api/hooks/useAccounts';
import { useAuthStore } from '../../src/store/authStore';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { colors } from '../../src/theme/colors';

type AccountType = 'checking' | 'savings' | 'credit_card' | 'investment' | 'loan' | 'cash' | 'other';

const ACCOUNT_TYPES: Array<{ label: string; value: AccountType }> = [
  { label: 'Checking', value: 'checking' },
  { label: 'Savings', value: 'savings' },
  { label: 'Cash', value: 'cash' },
  { label: 'Credit Card', value: 'credit_card' },
  { label: 'Investment', value: 'investment' },
  { label: 'Loan', value: 'loan' },
  { label: 'Other', value: 'other' },
];

export default function AccountFormModal() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = Boolean(id);

  const user = useAuthStore((state) => state.user);
  const { data: accountsData } = useAccounts();
  const accounts = Array.isArray(accountsData?.accounts) ? accountsData.accounts : [];
  const existing = accounts.find((a) => a.id === id);

  const [name, setName] = useState(existing?.name ?? '');
  const [type, setType] = useState<AccountType>((existing?.type as AccountType) ?? 'checking');
  const [initialBalance, setInitialBalance] = useState(
    existing?.balance != null ? String(existing.balance) : ''
  );
  const [institutionName, setInstitutionName] = useState(existing?.institution_name ?? '');
  const [currency, setCurrency] = useState(existing?.currency ?? user?.currency ?? 'BDT');

  const createMutation = useCreateAccount();
  const updateMutation = useUpdateAccount();
  const deleteMutation = useDeleteAccount();
  const isPending = createMutation.isPending || updateMutation.isPending || deleteMutation.isPending;

  const handleSubmit = () => {
    if (!name.trim()) {
      return Alert.alert('Validation Error', 'Account name is required.');
    }

    if (!isEdit) {
      const balanceNum = parseFloat(initialBalance);
      if (isNaN(balanceNum) || balanceNum < 0) {
        return Alert.alert('Validation Error', 'Please enter a valid initial balance (0 or more).');
      }

      createMutation.mutate(
        {
          name: name.trim(),
          type,
          balance: balanceNum,
          initial_balance: balanceNum,
          currency: currency.trim() || 'BDT',
          institution_name: institutionName.trim() || undefined,
          provider: institutionName.trim() || undefined,
        } as any,
        {
          onSuccess: () => router.back(),
          onError: (err: any) => {
            let msg = err.message || 'Failed to create account.';
            if (err.errors && typeof err.errors === 'object') {
              const firstKey = Object.keys(err.errors)[0];
              if (firstKey && err.errors[firstKey]?.[0]) {
                msg = err.errors[firstKey][0];
              }
            }
            Alert.alert('Error', msg);
          },
        }
      );
    } else if (id) {
      updateMutation.mutate(
        {
          id,
          payload: {
            name: name.trim(),
            type,
            institution_name: institutionName.trim() || undefined,
            provider: institutionName.trim() || undefined,
          } as any,
        },
        {
          onSuccess: () => router.back(),
          onError: (err: any) => {
            let msg = err.message || 'Failed to update account.';
            if (err.errors && typeof err.errors === 'object') {
              const firstKey = Object.keys(err.errors)[0];
              if (firstKey && err.errors[firstKey]?.[0]) {
                msg = err.errors[firstKey][0];
              }
            }
            Alert.alert('Error', msg);
          },
        }
      );
    }
  };

  const handleDelete = () => {
    if (!id) return;
    Alert.alert(
      'Delete Account',
      'Are you sure you want to delete this account? All associated transaction records will be preserved.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            deleteMutation.mutate(id, {
              onSuccess: () => router.back(),
              onError: (err: any) => Alert.alert('Error', err.message || 'Failed to delete account.'),
            });
          },
        },
      ]
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.handle} />
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{isEdit ? 'Edit Account' : 'Add New Account'}</Text>
        <TouchableOpacity onPress={() => router.back()} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <X size={22} color={colors.textMuted} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
        <Input
          label="Account Name"
          placeholder="e.g. Main Checking, Savings, Cash"
          value={name}
          onChangeText={setName}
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
            onChangeText={setInitialBalance}
            keyboardType="decimal-pad"
          />
        )}

        <Input
          label="Institution / Bank Name (optional)"
          placeholder="e.g. BRAC Bank, City Bank, Chase"
          value={institutionName}
          onChangeText={setInstitutionName}
        />

        {!isEdit && (
          <Input
            label="Currency"
            placeholder="BDT"
            value={currency}
            onChangeText={setCurrency}
            autoCapitalize="characters"
            maxLength={3}
          />
        )}

        <Button
          title={isEdit ? 'Update Account' : 'Create Account'}
          onPress={handleSubmit}
          loading={isPending}
          style={styles.submitBtn}
        />

        {isEdit && (
          <TouchableOpacity
            style={styles.deleteBtn}
            onPress={handleDelete}
            disabled={isPending}
          >
            <Trash2 size={18} color={colors.danger} />
            <Text style={styles.deleteBtnText}>Delete Account</Text>
          </TouchableOpacity>
        )}

        <Button title="Cancel" variant="outline" onPress={() => router.back()} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  form: {
    padding: 20,
    paddingBottom: 60,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: 8,
    marginTop: 4,
  },
  typePillRow: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  typePill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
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
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  typePillTextActive: {
    color: '#090D16',
    fontWeight: '700',
  },
  submitBtn: {
    marginTop: 12,
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: `${colors.danger}40`,
    backgroundColor: `${colors.danger}10`,
    marginTop: 10,
    marginBottom: 10,
  },
  deleteBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.danger,
  },
});
