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
import { useBudgets, useSetBudget, useDeleteBudget } from '../../src/api/hooks/useBudgets';
import { useCategories } from '../../src/api/hooks/useTransactions';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { colors } from '../../src/theme/colors';
import { getErrorMessage } from '../../src/utils/errorMessage';

export default function BudgetFormModal() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    id?: string;
    categoryId?: string;
    categoryName?: string;
    amount?: string;
  }>();

  const currentMonth = new Date().getMonth() + 1;
  const currentYear = new Date().getFullYear();

  const { data: budgets } = useBudgets(currentMonth, currentYear);
  const { data: categories } = useCategories();

  const budgetsList = Array.isArray(budgets) ? budgets : [];
  const categoriesList = Array.isArray(categories) ? categories : [];

  // Filter expense categories
  const expenseCategories = categoriesList.filter((c) => c.type === 'expense');

  // If id is provided, find existing budget
  const existingBudget = params.id
    ? budgetsList.find((b) => b.id === params.id)
    : params.categoryId
    ? budgetsList.find((b) => b.category_id === params.categoryId)
    : undefined;

  const isEdit = Boolean(existingBudget?.id || params.id);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(
    existingBudget?.category_id || params.categoryId || expenseCategories[0]?.id || ''
  );
  const [amount, setAmount] = useState<string>(
    existingBudget?.amount != null ? String(existingBudget.amount) : params.amount ?? ''
  );

  const setMutation = useSetBudget();
  const deleteMutation = useDeleteBudget();
  const isPending = setMutation.isPending || deleteMutation.isPending;

  const handleSubmit = () => {
    const categoryId = selectedCategoryId || expenseCategories[0]?.id;
    if (!categoryId) {
      return Alert.alert('Validation Error', 'Please select an expense category.');
    }

    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      return Alert.alert('Validation Error', 'Please enter a valid monthly budget amount greater than zero.');
    }

    setMutation.mutate(
      {
        category_id: categoryId,
        amount: amountNum,
        month: currentMonth,
        year: currentYear,
      },
      {
        onSuccess: () => router.back(),
        onError: (err: any) => Alert.alert('Error', getErrorMessage(err, 'Failed to save budget.')),
      }
    );
  };

  const handleDelete = () => {
    const budgetId = existingBudget?.id || params.id;
    if (!budgetId) return;

    Alert.alert(
      'Delete Budget',
      'Are you sure you want to remove this category budget?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            deleteMutation.mutate(budgetId, {
              onSuccess: () => router.back(),
              onError: (err: any) => Alert.alert('Error', getErrorMessage(err, 'Failed to delete budget.')),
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
        <Text style={styles.headerTitle}>{isEdit ? 'Edit Budget Limit' : 'Set Category Budget'}</Text>
        <TouchableOpacity onPress={() => router.back()} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <X size={22} color={colors.textMuted} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
        <Text style={styles.label}>Select Category</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pillRow}>
          {expenseCategories.map((cat) => {
            const isSelected = selectedCategoryId === cat.id;
            return (
              <TouchableOpacity
                key={cat.id}
                style={[styles.pill, isSelected && styles.pillActive]}
                onPress={() => setSelectedCategoryId(cat.id || '')}
              >
                <Text style={[styles.pillText, isSelected && styles.pillTextActive]}>
                  {cat.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <Input
          label="Monthly Spending Limit"
          placeholder="e.g. 15000"
          value={amount}
          onChangeText={setAmount}
          keyboardType="decimal-pad"
          autoFocus={!isEdit}
        />

        <Button
          title={isEdit ? 'Update Budget' : 'Set Budget Limit'}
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
            <Text style={styles.deleteBtnText}>Delete Budget Limit</Text>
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
  pillRow: {
    flexDirection: 'row',
    marginBottom: 20,
  },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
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
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  pillTextActive: {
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
