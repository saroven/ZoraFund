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
import { X, ArrowDownLeft, ArrowUpRight } from 'lucide-react-native';
import { useAccounts } from '../../src/api/hooks/useAccounts';
import { useCategories, useCreateTransaction } from '../../src/api/hooks/useTransactions';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { colors } from '../../src/theme/colors';

export default function AddTransactionModal() {
  const router = useRouter();

  const [type, setType] = useState<'expense' | 'income'>('expense');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [selectedAccountId, setSelectedAccountId] = useState<string>('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('');
  const [tags, setTags] = useState('');

  const { data: accountsData } = useAccounts();
  const { data: categories } = useCategories();
  const createMutation = useCreateTransaction();

  // Set default account and category if available
  const accounts = accountsData?.accounts || [];
  const filteredCategories = (categories || []).filter((c) => c.type === type);

  const handleSubmit = () => {
    const numericAmount = parseFloat(amount);
    if (isNaN(numericAmount) || numericAmount <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid amount greater than zero.');
      return;
    }

    const accountId = selectedAccountId || accounts[0]?.id;
    if (!accountId) {
      Alert.alert('Account Required', 'Please select a funding account.');
      return;
    }

    const categoryId = selectedCategoryId || filteredCategories[0]?.id;

    const today = new Date().toISOString().split('T')[0];

    createMutation.mutate(
      {
        account_id: accountId,
        category_id: categoryId,
        type,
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
          Alert.alert('Failed to Record', err.message || 'An error occurred.');
        },
      }
    );
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <View style={styles.header}>
        <Text style={styles.title}>New Transaction</Text>
        <TouchableOpacity style={styles.closeButton} onPress={() => router.back()}>
          <X size={22} color={colors.textPrimary} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {/* Type Toggle */}
        <View style={styles.typeSelector}>
          <TouchableOpacity
            style={[styles.typeButton, type === 'expense' ? styles.typeButtonExpense : null]}
            onPress={() => setType('expense')}
          >
            <ArrowUpRight size={18} color={type === 'expense' ? '#FFFFFF' : colors.textSecondary} />
            <Text style={[styles.typeText, type === 'expense' ? styles.typeTextActive : null]}>
              Expense
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.typeButton, type === 'income' ? styles.typeButtonIncome : null]}
            onPress={() => setType('income')}
          >
            <ArrowDownLeft size={18} color={type === 'income' ? '#FFFFFF' : colors.textSecondary} />
            <Text style={[styles.typeText, type === 'income' ? styles.typeTextActive : null]}>
              Income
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
                  {acc.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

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
                  {cat.name}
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

        <Button
          title={type === 'expense' ? 'Record Expense' : 'Record Income'}
          onPress={handleSubmit}
          loading={createMutation.isPending}
          style={styles.submitButton}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  typeSelector: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 4,
    marginBottom: 20,
  },
  typeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 8,
  },
  typeButtonExpense: {
    backgroundColor: colors.expense,
  },
  typeButtonIncome: {
    backgroundColor: colors.income,
  },
  typeText: {
    fontSize: 14,
    fontWeight: '700',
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
    fontSize: 32,
    fontWeight: '800',
    marginRight: 8,
  },
  amountInput: {
    flex: 1,
    fontSize: 28,
    fontWeight: '800',
    height: 60,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: 8,
    marginTop: 4,
  },
  pillRow: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    marginRight: 8,
  },
  pillActive: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    borderColor: colors.primary,
  },
  pillText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  pillTextActive: {
    color: colors.primary,
    fontWeight: '700',
  },
  submitButton: {
    marginTop: 20,
  },
});
