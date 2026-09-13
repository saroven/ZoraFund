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
import { X, ArrowDownLeft, ArrowUpRight, ArrowLeftRight, Trash2, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react-native';
import { useAccounts } from '../../src/api/hooks/useAccounts';
import {
  useCategories,
  useCreateTransaction,
  useUpdateTransaction,
  useDeleteTransaction,
  useTransaction,
} from '../../src/api/hooks/useTransactions';
import { Input } from '../../src/components/ui/Input';
import { HeaderTag } from '../../src/components/ui/HeaderTag';
import { DatePicker } from '../../src/components/ui/DatePicker';
import { Button } from '../../src/components/ui/Button';
import { colors } from '../../src/theme/colors';
import { typography } from '../../src/theme/typography';
import { getErrorMessage } from '../../src/utils/errorMessage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type TransactionKind = 'expense' | 'income' | 'transfer';

export default function AddTransactionModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id?: string; type?: string }>();
  const isEdit = !!params.id;

  const [type, setType] = useState<TransactionKind>((params.type as TransactionKind) || 'expense');
  const [amount, setAmount] = useState('');
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [selectedToAccountId, setSelectedToAccountId] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [payee, setPayee] = useState('');
  const [description, setDescription] = useState('');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');
  const [tags, setTags] = useState('');
  const [transactionDate, setTransactionDate] = useState(new Date().toISOString().split('T')[0]);
  const [isRecurring, setIsRecurring] = useState(false);
  const [generalError, setGeneralError] = useState('');
  const [showMoreDetails, setShowMoreDetails] = useState(false);

  const { data: accountsData } = useAccounts();
  const accounts = accountsData?.accounts ?? [];
  const { data: categories = [] } = useCategories();
  const { data: existingTx } = useTransaction(params.id);

  const createMutation = useCreateTransaction();
  const updateMutation = useUpdateTransaction();
  const deleteMutation = useDeleteTransaction();

  const isPending = createMutation.isPending || updateMutation.isPending || deleteMutation.isPending;

  // Pre-fill existing data in edit mode
  useEffect(() => {
    if (existingTx && isEdit) {
      const tx = existingTx as any;
      const txType: TransactionKind = tx.type === 'income' ? 'income' : tx.type === 'transfer' ? 'transfer' : 'expense';
      setType(txType);
      setAmount(String(tx.amount || ''));
      setSelectedAccountId(tx.account_id || '');
      setSelectedToAccountId(tx.to_account_id || '');
      setSelectedCategoryId(tx.category_id || '');
      setPayee(tx.payee || '');
      setDescription(tx.description || '');
      setReference(tx.reference || '');
      setNotes(tx.notes || '');
      setTags(Array.isArray(tx.tags) ? tx.tags.join(', ') : (tx.tags || ''));
      if (tx.transaction_date) {
        setTransactionDate(tx.transaction_date.split('T')[0]);
      }
      setIsRecurring(!!tx.is_recurring);
    }
  }, [existingTx, isEdit]);

  // Set default selection when accounts/categories load
  useEffect(() => {
    if (accounts.length > 0 && !selectedAccountId) {
      setSelectedAccountId(accounts[0].id || '');
    }
  }, [accounts, selectedAccountId]);

  const filteredCategories = categories.filter((c) => {
    if (type === 'expense') return c.type === 'expense' || !c.type;
    if (type === 'income') return c.type === 'income' || !c.type;
    return true;
  });

  useEffect(() => {
    if (filteredCategories.length > 0 && !selectedCategoryId) {
      setSelectedCategoryId(filteredCategories[0].id || '');
    }
  }, [filteredCategories, selectedCategoryId]);

  const currency = accounts.find((a) => a.id === (selectedAccountId || accounts[0]?.id))?.currency || 'BDT';

  const handleSubmit = async () => {
    setGeneralError('');

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setGeneralError('Please enter a valid amount greater than 0.');
      return;
    }

    if (accounts.length === 0) {
      Alert.alert(
        'No Account Found',
        'You need to create at least one account (e.g. Bank, Cash, or Wallet) before recording transactions.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Create Account Now', onPress: () => router.push('/modal/account-form') },
        ]
      );
      return;
    }

    const accountId = selectedAccountId || accounts[0]?.id;
    if (!accountId) {
      setGeneralError('Please select a valid account.');
      return;
    }


    const catId = selectedCategoryId || filteredCategories[0]?.id;
    const selectedCategory = categories.find((c) => c.id === catId);
    const selectedToAccount = accounts.find((a) => a.id === selectedToAccountId);

    const defaultTitle = type === 'transfer'
      ? (selectedToAccount ? `Transfer to ${selectedToAccount.name}` : 'Transfer')
      : (selectedCategory?.name || (type === 'income' ? 'Income' : 'Expense'));

    const finalDescription = description.trim() || payee.trim() || defaultTitle;


    const payload: any = {
      type,
      amount: parsedAmount,
      account_id: accountId,
      transaction_date: transactionDate,
      payee: payee.trim() || undefined,
      description: finalDescription,
      reference: reference.trim() || undefined,

      notes: notes.trim() || undefined,
      tags: tags.trim() ? tags.split(',').map((t) => t.trim()).filter(Boolean) : undefined,
      is_recurring: isRecurring,
      currency,
    };

    if (type === 'transfer') {
      if (!selectedToAccountId) {
        setGeneralError('Please select a destination (To) account for transfer.');
        return;
      }
      if (selectedToAccountId === accountId) {
        setGeneralError('Source and destination accounts must be different.');
        return;
      }
      payload.to_account_id = selectedToAccountId;
    } else {
      if (catId) payload.category_id = catId;
    }


    try {
      if (isEdit && params.id) {
        await updateMutation.mutateAsync({ id: params.id, ...payload });
      } else {
        await createMutation.mutateAsync(payload);
      }
      router.back();
    } catch (err: any) {
      setGeneralError(getErrorMessage(err, 'Failed to save transaction. Please check inputs.'));
    }
  };

  const handleDelete = () => {
    if (!params.id) return;
    Alert.alert(
      'Delete Transaction',
      'Are you sure you want to delete this transaction record?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteMutation.mutateAsync(params.id!);
              router.back();
            } catch (err: any) {
              setGeneralError(getErrorMessage(err, 'Failed to delete transaction.'));
            }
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
          <HeaderTag label={isEdit ? 'EDIT ENTRY' : 'QUICK ENTRY'} />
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
            <ArrowUpRight size={14} color={type === 'expense' ? '#FFFFFF' : colors.textSecondary} />
            <Text style={[styles.typeText, type === 'expense' ? styles.typeTextActive : null]}>
              EXPENSE
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.typeButton, type === 'income' ? styles.typeButtonIncome : null]}
            onPress={() => setType('income')}
          >
            <ArrowDownLeft size={14} color={type === 'income' ? '#FFFFFF' : colors.textSecondary} />
            <Text style={[styles.typeText, type === 'income' ? styles.typeTextActive : null]}>
              INCOME
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.typeButton, type === 'transfer' ? styles.typeButtonTransfer : null]}
            onPress={() => setType('transfer')}
          >
            <ArrowLeftRight size={14} color={type === 'transfer' ? '#FFFFFF' : colors.textSecondary} />
            <Text style={[styles.typeText, type === 'transfer' ? styles.typeTextActive : null]}>
              TRANSFER
            </Text>
          </TouchableOpacity>
        </View>

        {/* Big Amount Input */}
        <Text style={styles.inputLabel}>AMOUNT ({currency})</Text>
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
            containerStyle={{ flex: 1, marginBottom: 0 }}
            style={styles.amountInput}
            autoFocus={!isEdit}
          />
        </View>

        {/* Account Selector Pills */}
        <Text style={styles.inputLabel}>{type === 'transfer' ? 'From Account' : 'Account'}</Text>
        {accounts.length === 0 ? (
          <View style={styles.noAccountBox}>
            <View style={styles.noAccountHeader}>
              <AlertCircle size={15} color={colors.warning} />
              <Text style={styles.noAccountTitle}>No Financial Accounts Found</Text>
            </View>
            <Text style={styles.noAccountSubtext}>
              You need at least one account (e.g. Bank Account, Cash, Mobile Wallet) to record transactions.
            </Text>
            <TouchableOpacity
              style={styles.createAccountBtn}
              onPress={() => router.push('/modal/account-form')}
              activeOpacity={0.8}
            >
              <Text style={styles.createAccountBtnText}>+ CREATE YOUR FIRST ACCOUNT</Text>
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
                    {(acc.name || '').toUpperCase()}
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
                        {(acc.name || '').toUpperCase()}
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

        {/* Quick Description Input */}
        <Input
          label="Description / Merchant"
          placeholder="e.g. Starburst Supermarket, Uber, Rent"
          value={description || payee}
          onChangeText={(txt) => {
            setDescription(txt);
            if (!payee) setPayee(txt);
          }}
        />

        {/* Expandable Optional Details Toggle */}
        <TouchableOpacity
          style={styles.moreDetailsToggle}
          onPress={() => setShowMoreDetails(!showMoreDetails)}
          activeOpacity={0.7}
        >
          {showMoreDetails ? <ChevronUp size={14} color={colors.primary} /> : <ChevronDown size={14} color={colors.primary} />}
          <Text style={styles.moreDetailsText}>
            {showMoreDetails ? 'HIDE OPTIONAL DETAILS' : '+ MORE DETAILS (DATE, NOTES, TAGS)'}
          </Text>
        </TouchableOpacity>

        {showMoreDetails && (
          <View style={styles.moreDetailsContainer}>
            <DatePicker
              label="Date"
              value={transactionDate}
              onChange={setTransactionDate}
              showPresets
            />

            <Input
              label="Payee / Merchant"
              placeholder="e.g. Starburst Supermarket, Uber, Amazon"
              value={payee}
              onChangeText={setPayee}
            />

            <Input
              label="Reference Number"
              placeholder="e.g. TXN-984210"
              value={reference}
              onChangeText={setReference}
            />

            <Input
              label="Notes"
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
          </View>
        )}
      </ScrollView>

      {/* Sticky Bottom Action Bar — ALWAYS 100% VISIBLE WITHOUT SCROLLING */}
      <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom + 8, 14) }]}>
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
            <Trash2 size={14} color={colors.danger} />
            <Text style={styles.deleteBtnText}>DELETE TRANSACTION</Text>
          </TouchableOpacity>
        )}
      </View>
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
  title: {
    ...typography.heading.lg,
    color: colors.textPrimary,
  },
  closeButton: {
    padding: 4,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 16,
  },
  typeSelector: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  typeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 10,
    borderRadius: 2,
    borderWidth: 1.5,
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
    gap: 8,
  },
  currencyPrefix: {
    ...typography.monoPrimary.hero,
    fontSize: 24,
  },
  amountInput: {
    height: 48,
    fontSize: 20,
    fontWeight: '700',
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
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: 8,
  },
  pillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  pillText: {
    ...typography.monoPrimary.label,
    fontSize: 11,
    color: colors.textMuted,
  },
  pillTextActive: {
    color: '#090D16',
    fontWeight: '700',
  },
  moreDetailsToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 2,
    marginTop: 4,
    marginBottom: 14,
  },
  moreDetailsText: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.primary,
  },
  moreDetailsContainer: {
    marginTop: 4,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    backgroundColor: colors.surface,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: colors.border,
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
  bottomBar: {
    paddingHorizontal: 20,
    paddingTop: 12,
    backgroundColor: colors.background,
    borderTopWidth: 2,
    borderTopColor: colors.border,
    gap: 8,
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: `${colors.danger}60`,
    backgroundColor: `${colors.danger}15`,
  },
  deleteBtnText: {
    ...typography.monoPrimary.label,
    fontSize: 10,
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
  createAccountLinkText: {
    ...typography.monoPrimary.label,
    fontSize: 11,
    color: '#090D16',
  },
  noAccountBox: {
    backgroundColor: `${colors.warning}15`,
    borderWidth: 1,
    borderColor: `${colors.warning}50`,
    padding: 14,
    borderRadius: 2,
    marginBottom: 16,
  },
  noAccountHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  noAccountTitle: {
    ...typography.monoPrimary.label,
    fontSize: 11,
    color: colors.warning,
    fontWeight: '700',
  },
  noAccountSubtext: {
    ...typography.body.sm,
    fontSize: 12,
    color: colors.textMuted,
    marginBottom: 10,
    lineHeight: 16,
  },
  createAccountBtn: {
    backgroundColor: colors.primary,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 2,
    alignItems: 'center',
  },
  createAccountBtnText: {
    ...typography.monoPrimary.label,
    fontSize: 11,
    color: '#090D16',
    fontWeight: '700',
  },
});

