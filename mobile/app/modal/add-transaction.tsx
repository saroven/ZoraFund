import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { X, ArrowDownLeft, ArrowUpRight, AlertCircle } from 'lucide-react-native';
import { useAccounts } from '../../src/api/hooks/useAccounts';
import { useCategories, useCreateTransaction } from '../../src/api/hooks/useTransactions';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { colors } from '../../src/theme/colors';
import { typography } from '../../src/theme/typography';

export default function AddTransactionModal() {
  const router = useRouter();

  const [type, setType] = useState<'expense' | 'income'>('expense');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [selectedAccountId, setSelectedAccountId] = useState<string>('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('');
  const [tags, setTags] = useState('');

  const [generalError, setGeneralError] = useState<string | null>(null);

  const { data: accountsData } = useAccounts();
  const { data: categories } = useCategories();
  const createMutation = useCreateTransaction();

  // Set default account and category if available
  const accounts: any[] = Array.isArray(accountsData?.accounts)
    ? accountsData.accounts
    : [];
  const categoriesList: any[] = Array.isArray(categories) ? categories : [];
  const filteredCategories: any[] = categoriesList.filter((c: any) => c.type === type);

  const handleSubmit = () => {
    setGeneralError(null);
    const numericAmount = parseFloat(amount);
    if (isNaN(numericAmount) || numericAmount <= 0) {
      setGeneralError('Please enter a valid amount greater than zero.');
      Alert.alert('Invalid Amount', 'Please enter a valid amount greater than zero.');
      return;
    }

    const accountId = selectedAccountId || accounts[0]?.id;
    if (!accountId) {
      setGeneralError('Please create or select a funding account.');
      Alert.alert('Account Required', 'Please select a funding account.');
      return;
    }

    const categoryId = selectedCategoryId || filteredCategories[0]?.id;

    const today = new Date().toISOString().split('T')[0];

    const backendType = type === 'income' ? 'credit' : 'debit';

    createMutation.mutate(
      {
        account_id: accountId,
        category_id: categoryId,
        type: backendType as any,
        amount: numericAmount,
        transaction_date: today,
        description: description.trim() || undefined,
        tags: tags ? tags.split(',').map((t) => t.trim()).filter(Boolean) : undefined,
      },
      {
        onSuccess: () => {
          router.back();
        },
        onError: (err: any) => {
          let msg = err.message || 'An error occurred.';
          if (err.errors && typeof err.errors === 'object') {
            const firstKey = Object.keys(err.errors)[0];
            if (firstKey && err.errors[firstKey]?.[0]) {
              msg = err.errors[firstKey][0];
            }
          }
          setGeneralError(msg);
          Alert.alert('Failed to Record', msg);
        },
      }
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
          <Text style={styles.headerSubtitle}>[ QUICK ENTRY ]</Text>
          <Text style={styles.title}>New Transaction</Text>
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
            <ArrowUpRight size={18} color={type === 'expense' ? '#FFFFFF' : colors.textSecondary} />
            <Text style={[styles.typeText, type === 'expense' ? styles.typeTextActive : null]}>
              EXPENSE
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.typeButton, type === 'income' ? styles.typeButtonIncome : null]}
            onPress={() => setType('income')}
          >
            <ArrowDownLeft size={18} color={type === 'income' ? '#FFFFFF' : colors.textSecondary} />
            <Text style={[styles.typeText, type === 'income' ? styles.typeTextActive : null]}>
              INCOME
            </Text>
          </TouchableOpacity>
        </View>

        {/* Big Amount Input */}
        <View style={styles.amountContainer}>
          <Text style={[styles.currencyPrefix, { color: type === 'expense' ? colors.expense : colors.income }]}>
            {type === 'expense' ? '-' : '+'}
          </Text>
          <Input
            placeholder="0.00"
            keyboardType="decimal-pad"
            value={amount}
            onChangeText={setAmount}
            style={styles.amountInput}
            autoFocus
          />
        </View>

        {/* Account Selector Pills */}
        <Text style={styles.inputLabel}>Account</Text>
        {accounts.length === 0 ? (
          <View style={styles.noAccountBox}>
            <Text style={styles.noAccountText}>No accounts found. Create an account to log transactions.</Text>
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

        {/* Category Selector Pills */}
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

        {/* Description & Tags */}
        <Input
          label="Description / Note (optional)"
          placeholder="e.g. Weekly Groceries"
          value={description}
          onChangeText={setDescription}
        />

        <Input
          label="Tags (comma separated)"
          placeholder="food, supermarket, cash"
          value={tags}
          onChangeText={setTags}
        />

        <View style={styles.buttonStack}>
          <Button
            title={type === 'expense' ? 'RECORD EXPENSE' : 'RECORD INCOME'}
            onPress={handleSubmit}
            loading={createMutation.isPending}
          />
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
    paddingBottom: 40,
  },
  typeSelector: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  typeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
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
  typeText: {
    ...typography.monoPrimary.label,
    fontSize: 12,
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
  buttonStack: {
    marginTop: 16,
    gap: 10,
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
