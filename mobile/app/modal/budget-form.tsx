import React, { useState } from 'react';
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
  ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X, Trash2 } from 'lucide-react-native';
import { useBudgets, useSetBudget, useDeleteBudget } from '../../src/api/hooks/useBudgets';
import { useCategories } from '../../src/api/hooks/useTransactions';
import { Input } from '../../src/components/ui/Input';
import { HeaderTag } from '../../src/components/ui/HeaderTag';
import { Button } from '../../src/components/ui/Button';
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { colors } from '../../src/theme/colors';
import { typography } from '../../src/theme/typography';
import { getErrorMessage } from '../../src/utils/errorMessage';

export default function BudgetFormModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    id?: string;
    categoryId?: string;
    categoryName?: string;
    amount?: string;
  }>();

  const currentMonth = new Date().getMonth() + 1;
  const currentYear = new Date().getFullYear();

  const { data: overview } = useBudgets(currentMonth, currentYear);
  const { data: overview, isLoading: isOverviewLoading } = useBudgets(currentMonth, currentYear);
  const { data: categories } = useCategories();

  const budgetsList = overview?.categories ?? [];
  const categoriesList = Array.isArray(categories) ? categories : [];

  const expenseCategories = categoriesList.filter((c) => c.type === 'expense');

  const existingBudget = params.id
    ? budgetsList.find((b) => b.id === params.id)
    : params.categoryId
    ? budgetsList.find((b) => b.category_id === params.categoryId)
    : undefined;

  const isEdit = Boolean(existingBudget?.id || params.id);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(
    existingBudget?.category_id || params.categoryId || expenseCategories[0]?.id || ''
    existingBudget?.category_id || params.categoryId || ''
  );
  const [amount, setAmount] = useState<string>(
    existingBudget?.budget_amount != null ? String(existingBudget.budget_amount) : params.amount ?? ''
  );
  const [notes, setNotes] = useState<string>(existingBudget?.notes ?? '');
  const [errors, setErrors] = useState<{ categoryId?: string; amount?: string }>({});

  useEffect(() => {
    if (existingBudget) {
      if (existingBudget.category_id) setSelectedCategoryId(existingBudget.category_id);
      if (existingBudget.budget_amount != null) setAmount(String(existingBudget.budget_amount));
      if (existingBudget.notes != null) setNotes(existingBudget.notes);
    }
  }, [existingBudget]);

  const setMutation = useSetBudget();
  const deleteMutation = useDeleteBudget();
  const isPending = setMutation.isPending || deleteMutation.isPending;

  const handleSubmit = () => {
    if (isPending) return;
    const categoryId = selectedCategoryId || expenseCategories[0]?.id;
    if (!categoryId) {
      return Alert.alert('Validation Error', 'Please select an expense category.');
  const validate = () => {
    const newErrors: { categoryId?: string; amount?: string } = {};
    if (!selectedCategoryId) {
      newErrors.categoryId = 'Please select an expense category.';
    }

    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      return Alert.alert('Validation Error', 'Please enter a valid monthly budget amount greater than zero.');
      newErrors.amount = 'Please enter a valid monthly budget amount greater than zero.';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (isPending) return;
    if (!validate()) return;

    const amountNum = parseFloat(amount);

    setMutation.mutate(
      {
        category_id: categoryId,
        category_id: selectedCategoryId,
        amount: amountNum,
        month: currentMonth,
        year: currentYear,
        notes: notes.trim() || undefined,
      },
      {
        onSuccess: () => router.back(),
        onError: (err: any) => Alert.alert('Error', getErrorMessage(err, 'Failed to save budget.')),
      }
    );
  };

  const handleDelete = () => {
    const budgetId = existingBudget?.id || params.id;
    if (!budgetId || isPending) return;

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
    <ModalSheet style={styles.container}>
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1 }}
    >
      <View style={styles.header}>
        <View>
          <HeaderTag label={isEdit ? 'EDIT BUDGET' : 'NEW BUDGET'} />
          <Text style={styles.headerTitle}>{isEdit ? 'Edit Budget Limit' : 'Set Category Budget'}</Text>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}
        style={{ flex: 1 }}
      >
        <View style={styles.header}>
          <View>
            <HeaderTag label={isEdit ? 'EDIT BUDGET' : 'NEW BUDGET'} />
            <Text style={styles.headerTitle}>{isEdit ? 'Edit Budget Limit' : 'Set Category Budget'}</Text>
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
                  {(cat.name ?? '').toUpperCase()}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
        {isEdit && isOverviewLoading && !existingBudget ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loadingText}>LOADING BUDGET...</Text>
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={[
              styles.form,
              { paddingBottom: Math.max(insets.bottom + 20, 32) },
            ]}
            keyboardShouldPersistTaps="handled"
          >
            <Text style={styles.label}>Select Category</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pillRow}>
              {expenseCategories.map((cat) => {
                const isSelected = selectedCategoryId === cat.id;
                return (
                  <TouchableOpacity
                    key={cat.id}
                    style={[styles.pill, isSelected && styles.pillActive]}
                    onPress={() => {
                      setSelectedCategoryId(cat.id || '');
                      if (errors.categoryId) setErrors((prev) => ({ ...prev, categoryId: undefined }));
                    }}
                  >
                    <Text style={[styles.pillText, isSelected && styles.pillTextActive]}>
                      {(cat.name ?? '').toUpperCase()}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
            {errors.categoryId && (
              <Text style={styles.errorText} accessibilityLiveRegion="polite">
                {errors.categoryId}
              </Text>
            )}

        <Input
          label="Monthly Spending Limit"
          placeholder="e.g. 15000"
          value={amount}
          onChangeText={setAmount}
          keyboardType="decimal-pad"
          autoFocus={!isEdit}
        />
            <Input
              label="Monthly Spending Limit"
              placeholder="e.g. 15000"
              value={amount}
              onChangeText={(v) => {
                setAmount(v);
                if (errors.amount) setErrors((prev) => ({ ...prev, amount: undefined }));
              }}
              error={errors.amount}
              keyboardType="decimal-pad"
              autoFocus={!isEdit}
            />

        <Input
          label="Notes / Strategy (optional)"
          placeholder="Add budget notes or guidelines..."
          value={notes}
          onChangeText={setNotes}
          multiline
          numberOfLines={2}
        />
            <Input
              label="Notes / Strategy (optional)"
              placeholder="Add budget notes or guidelines..."
              value={notes}
              onChangeText={setNotes}
              multiline
              numberOfLines={2}
            />

        <View style={styles.buttonStack}>
          <Button
            title={isEdit ? 'UPDATE BUDGET' : 'SET BUDGET LIMIT'}
            onPress={handleSubmit}
            loading={isPending}
          />
            <View style={styles.buttonStack}>
              <Button
                title={isEdit ? 'UPDATE BUDGET' : 'SET BUDGET LIMIT'}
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
              <Text style={styles.deleteBtnText}>DELETE BUDGET LIMIT</Text>
            </TouchableOpacity>
          )}
              {isEdit && (
                <TouchableOpacity
                  style={styles.deleteBtn}
                  onPress={handleDelete}
                  disabled={isPending}
                >
                  <Trash2 size={16} color={colors.danger} />
                  <Text style={styles.deleteBtnText}>DELETE BUDGET LIMIT</Text>
                </TouchableOpacity>
              )}

          <Button title="CANCEL" variant="outline" onPress={() => router.back()} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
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
  errorText: {
    ...typography.body.sm,
    color: colors.danger,
    marginTop: -12,
    marginBottom: 12,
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
  pillRow: {
    flexDirection: 'row',
    marginBottom: 20,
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
    color: '#FFFFFF',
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
});
