import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Alert,
  Switch,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { X, ArrowDownLeft, ArrowUpRight, ArrowLeftRight, Trash2, AlertCircle } from 'lucide-react-native';
import { useAccounts } from '../../src/api/hooks/useAccounts';
import {
  useCategories,
  useCreateTransaction,
  useUpdateTransaction,
  useDeleteTransaction,
  useTransaction,
} from '../../src/api/hooks/useTransactions';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { colors } from '../../src/theme/colors';
import { typography } from '../../src/theme/typography';
import { getErrorMessage } from '../../src/utils/errorMessage';

type TransactionKind = 'expense' | 'income' | 'transfer';

export default function AddTransactionModal() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = Boolean(id);

  const { data: existingTx } = useTransaction(id);
  const { data: accountsData } = useAccounts();
  const { data: categories } = useCategories();

  const createMutation = useCreateTransaction();
  const updateMutation = useUpdateTransaction();
  const deleteMutation = useDeleteTransaction();
  const isPending =
    createMutation.isPending || updateMutation.isPending || deleteMutation.isPending;

  const accounts: any[] = Array.isArray(accountsData?.accounts) ? accountsData.accounts : [];
  const categoriesList: any[] = Array.isArray(categories) ? categories : [];

  const [type, setType] = useState<TransactionKind>('expense');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [selectedAccountId, setSelectedAccountId] = useState<string>('');
  const [selectedToAccountId, setSelectedToAccountId] = useState<string>('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('');
  const [payee, setPayee] = useState('');
  const [transactionDate, setTransactionDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');
  const [tags, setTags] = useState('');
  const [isRecurring, setIsRecurring] = useState(false);

  const [generalError, setGeneralError] = useState<string | null>(null);

  // Pre-fill fields when editing an existing transaction
  useEffect(() => {
    if (existingTx) {
      const rawType = (existingTx.type as string);
      const txType: TransactionKind =
        rawType === 'credit' || rawType === 'income'
          ? 'income'
          : rawType === 'transfer'
          ? 'transfer'
          : 'expense';

      setType(txType);
      setAmount(String(existingTx.amount ?? ''));
      setDescription(existingTx.description ?? '');
      setSelectedAccountId(existingTx.account_id ?? '');
      setSelectedToAccountId((existingTx as any).to_account_id ?? '');
      setSelectedCategoryId(existingTx.category_id ?? '');
      setPayee((existingTx as any).payee ?? '');
      setTransactionDate(
        existingTx.transaction_date ? existingTx.transaction_date.split('T')[0] : new Date().toISOString().split('T')[0]
      );
      setReference((existingTx as any).reference ?? '');
      setNotes((existingTx as any).notes ?? '');
      const rawTags = (existingTx as any).tags;
      setTags(Array.isArray(rawTags) ? rawTags.join(', ') : rawTags ?? '');
      setIsRecurring((existingTx as any).is_recurring ?? false);
    }
  }, [existingTx]);

  const filteredCategories: any[] = categoriesList.filter((c: any) => c.type === type);

  const handleSubmit = () => {
    setGeneralError(null);
    const numericAmount = parseFloat(amount);
    if (isNaN(numericAmount) || numericAmount <= 0) {
      setGeneralError('Please enter a valid amount greater than zero.');
      return;
    }

    const accountId = selectedAccountId || accounts[0]?.id;
    if (!accountId) {
      setGeneralError('Please create or select a funding account.');
      return;
    }

    if (type === 'transfer' && !selectedToAccountId) {
      setGeneralError('Please select a destination account for transfer.');
      return;
    }

    const categoryId = type !== 'transfer' ? (selectedCategoryId || filteredCategories[0]?.id) : undefined;
    const backendType = type === 'income' ? 'credit' : type === 'transfer' ? 'transfer' : 'debit';

    const parsedTags = tags ? tags.split(',').map((t) => t.trim()).filter(Boolean) : undefined;

    const payload: any = {
      account_id: accountId,
      to_account_id: type === 'transfer' ? selectedToAccountId : undefined,
      category_id: categoryId,
      type: backendType,
      amount: numericAmount,
      transaction_date: transactionDate || new Date().toISOString().split('T')[0],
      description: description.trim() || undefined,
      payee: payee.trim() || undefined,
      reference: reference.trim() || undefined,
      notes: notes.trim() || undefined,
      tags: parsedTags,
      is_recurring: isRecurring,
    };

    if (isEdit && id) {
      updateMutation.mutate(
        { id, payload },
        {
          onSuccess: () => router.back(),
          onError: (err: any) => {
            const msg = getErrorMessage(err, 'Failed to update transaction.');
            setGeneralError(msg);
            Alert.alert('Update Failed', msg);
          },
        }
      );
    } else {
      createMutation.mutate(payload, {
        onSuccess: () => router.back(),
        onError: (err: any) => {
          const msg = getErrorMessage(err, 'Failed to record transaction.');
          setGeneralError(msg);
          Alert.alert('Failed to Record', msg);
        },
      });
    }
  };

  const handleDelete = () => {
    if (!id) return;
    Alert.alert(
      'Delete Transaction',
      'Are you sure you want to delete this transaction record? Account balances will be recalculated.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            deleteMutation.mutate(id, {
              onSuccess: () => router.back(),
              onError: (err: any) => Alert.alert('Error', err.message || 'Failed to delete transaction.'),
            });
          },
        },
      ]
    );
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <View style={styles.handle} />
      <View style={styles.header}>
        <View>
          <Text style={styles.headerSubtitle}>[ {isEdit ? 'EDIT ENTRY' : 'QUICK ENTRY'} ]</Text>
          <Text style={styles.title}>{isEdit ? 'Edit Transaction' : 'New Transaction'}</Text>
        </View>
        <TouchableOpacity style={styles.closeButton} onPress={() => router.back()}>
          <X size={22} color={colors.textPrimary} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {generalError ? (
          <View style={styles.errorBanner}>
            <AlertCircle size={16} color={colors.danger} />
            <Text style={styles.errorBannerText}>{generalError}</Text>
          </View>
        ) : null}

        {/* Type Toggle */}
        <View style={styles.typeSelector}>
          <TouchableOpacity
            style={[styles.typeButton, type === 'expense' ? styles.typeButtonExpense : null]}
            onPress={() => setType('expense')}
          >
            <ArrowUpRight size={16} color={type === 'expense' ? '#FFFFFF' : colors.textSecondary} />
            <Text style={[styles.typeText, type === 'expense' ? styles.typeTextActive : null]}>
              EXPENSE
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.typeButton, type === 'income' ? styles.typeButtonIncome : null]}
            onPress={() => setType('income')}
          >
            <ArrowDownLeft size={16} color={type === 'income' ? '#FFFFFF' : colors.textSecondary} />
            <Text style={[styles.typeText, type === 'income' ? styles.typeTextActive : null]}>
              INCOME
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.typeButton, type === 'transfer' ? styles.typeButtonTransfer : null]}
            onPress={() => setType('transfer')}
          >
            <ArrowLeftRight size={16} color={type === 'transfer' ? '#FFFFFF' : colors.textSecondary} />
            <Text style={[styles.typeText, type === 'transfer' ? styles.typeTextActive : null]}>
              TRANSFER
            </Text>
          </TouchableOpacity>
        </View>

        {/* Big Amount Input */}
        <View style={styles.amountContainer}>
          <Text
            style={[
              styles.currencyPrefix,
              { color: type === 'expense' ? colors.expense : type === 'income' ? colors.income : colors.transfer },
            ]}
          >
            {type === 'expense' ? '-' : type === 'income' ? '+' : '⇄'}
          </Text>
          <Input
            placeholder="0.00"
            keyboardType="decimal-pad"
            value={amount}
            onChangeText={setAmount}
            style={styles.amountInput}
            autoFocus={!isEdit}
          />
        </View>

        {/* Account Selector Pills */}
        <Text style={styles.inputLabel}>{type === 'transfer' ? 'From Account' : 'Account'}</Text>
        {accounts.length === 0 ? (
          <View style={styles.noAccountBox}>
            <Text style={styles.noAccountText}>No accounts found. Create an account first.</Text>
            <TouchableOpacity
              style={styles.createAccountLink}
              onPress={() => router.push('/modal/account-form')}
            >
              <Text style={styles.createAccountLinkText}>+ ADD ACCOUNT</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pillRow}>
            {accounts.map((acc) => {
              const isSelected = (selectedAccountId || accounts[0]?.id) === acc.id;
              return (
                <TouchableOpacity
                  key={acc.id}
                  style={[styles.pill, isSelected ? styles.pillActive : null]}
                  onPress={() => setSelectedAccountId(acc.id || '')}
                >
                  <Text style={[styles.pillText, isSelected ? styles.pillTextActive : null]}>
                    {acc.name.toUpperCase()}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        {/* Destination Account selector for Transfer */}
        {type === 'transfer' && (
          <>
            <Text style={styles.inputLabel}>To Account (Destination)</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pillRow}>
              {accounts
                .filter((acc) => acc.id !== (selectedAccountId || accounts[0]?.id))
                .map((acc) => {
                  const isSelected = selectedToAccountId === acc.id;
                  return (
                    <TouchableOpacity
                      key={acc.id}
                      style={[styles.pill, isSelected ? styles.pillActive : null]}
                      onPress={() => setSelectedToAccountId(acc.id || '')}
                    >
                      <Text style={[styles.pillText, isSelected ? styles.pillTextActive : null]}>
                        {acc.name.toUpperCase()}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
            </ScrollView>
          </>
        )}

        {/* Category Selector Pills (only for expense/income) */}
        {type !== 'transfer' && (
          <>
            <Text style={styles.inputLabel}>Category</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pillRow}>
              {filteredCategories.map((cat) => {
                const isSelected = (selectedCategoryId || filteredCategories[0]?.id) === cat.id;
                return (
                  <TouchableOpacity
                    key={cat.id}
                    style={[styles.pill, isSelected ? styles.pillActive : null]}
                    onPress={() => setSelectedCategoryId(cat.id || '')}
                  >
                    <Text style={[styles.pillText, isSelected ? styles.pillTextActive : null]}>
                      {cat.name.toUpperCase()}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </>
        )}

        <Input
          label="Date (YYYY-MM-DD)"
          placeholder="2026-09-10"
          value={transactionDate}
          onChangeText={setTransactionDate}
        />

        <Input
          label="Payee / Merchant (optional)"
          placeholder="e.g. Starburst Supermarket, Uber, Amazon"
          value={payee}
          onChangeText={setPayee}
        />

        <Input
          label="Description / Title"
          placeholder="e.g. Monthly Grocery Restock"
          value={description}
          onChangeText={setDescription}
        />

        <Input
          label="Reference Number (optional)"
          placeholder="e.g. TXN-984210"
          value={reference}
          onChangeText={setReference}
        />

        <Input
          label="Notes (optional)"
          placeholder="Additional comments or context..."
          value={notes}
          onChangeText={setNotes}
          multiline
          numberOfLines={2}
        />

        <Input
          label="Tags (comma separated)"
          placeholder="food, grocery, essential"
          value={tags}
          onChangeText={setTags}
        />

        {/* Is Recurring Switch */}
        <View style={styles.switchRow}>
          <View style={styles.switchInfo}>
            <Text style={styles.switchTitle}>Recurring Transaction</Text>
            <Text style={styles.switchSubtitle}>Flag this transaction as part of a recurring schedule</Text>
          </View>
          <Switch
            value={isRecurring}
            onValueChange={setIsRecurring}
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor="#FFFFFF"
          />
        </View>

        <View style={styles.buttonStack}>
          <Button
            title={
              isEdit
                ? 'UPDATE TRANSACTION'
                : type === 'expense'
                ? 'RECORD EXPENSE'
                : type === 'income'
                ? 'RECORD INCOME'
                : 'RECORD TRANSFER'
            }
            onPress={handleSubmit}
            loading={isPending}
          />

          {isEdit && (
            <TouchableOpacity
              style={styles.deleteBtn}
              onPress={handleDelete}
              disabled={isPending}
            >
              <Trash2 size={16} color={colors.danger} />
              <Text style={styles.deleteBtnText}>DELETE TRANSACTION</Text>
            </TouchableOpacity>
          )}

          <Button title="CANCEL" variant="outline" onPress={() => router.back()} />
        </View>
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
    width: 36,
    height: 3,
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
    borderBottomWidth: 2,
    borderBottomColor: colors.border,
  },
  headerSubtitle: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.primary,
    marginBottom: 2,
  },
  title: {
    ...typography.display.md,
    fontSize: 20,
    color: colors.textPrimary,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 2,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 60,
  },
  typeSelector: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 20,
  },
  typeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 10,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  typeButtonExpense: {
    backgroundColor: colors.expense,
    borderColor: colors.expense,
  },
  typeButtonIncome: {
    backgroundColor: colors.income,
    borderColor: colors.income,
  },
  typeButtonTransfer: {
    backgroundColor: colors.transfer,
    borderColor: colors.transfer,
  },
  typeText: {
    ...typography.monoPrimary.label,
    fontSize: 11,
    color: colors.textSecondary,
  },
  typeTextActive: {
    color: '#FFFFFF',
  },
  amountContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  currencyPrefix: {
    ...typography.monoPrimary.hero,
    fontSize: 32,
    marginRight: 8,
  },
  amountInput: {
    flex: 1,
    height: 60,
  },
  inputLabel: {
    ...typography.monoPrimary.label,
    fontSize: 11,
    color: colors.textSecondary,
    marginBottom: 8,
    marginTop: 4,
  },
  pillRow: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 2,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    marginRight: 8,
  },
  pillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  pillText: {
    ...typography.monoPrimary.label,
    fontSize: 11,
    color: colors.textSecondary,
  },
  pillTextActive: {
    color: '#FFFFFF',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    marginBottom: 16,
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
    marginTop: 16,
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
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: `${colors.danger}15`,
    borderWidth: 1,
    borderColor: `${colors.danger}40`,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 2,
    marginBottom: 14,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 13,
    color: colors.danger,
    fontWeight: '600',
  },
  noAccountBox: {
    backgroundColor: `${colors.warning}10`,
    borderWidth: 1,
    borderColor: `${colors.warning}30`,
    padding: 12,
    borderRadius: 2,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  noAccountText: {
    flex: 1,
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  createAccountLink: {
    backgroundColor: colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 2,
  },
  createAccountLinkText: {
    ...typography.monoPrimary.label,
    fontSize: 11,
    color: '#FFFFFF',
  },
});

