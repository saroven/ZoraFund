import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useNetworkStore } from '../../src/store/networkStore';
import { OfflineEditNotice } from '../../src/components/common/OfflineEditNotice';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X, Trash2 } from 'lucide-react-native';
import { useBudgets, useSetBudget, useDeleteBudget } from '../../src/api/hooks/useBudgets';
import { useCategories } from '../../src/api/hooks/useTransactions';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { useTheme } from '../../src/theme/useTheme';
import { typography } from '../../src/theme/typography';
import { getErrorMessage } from '../../src/utils/errorMessage';
import { validateAmountText, parseValidatedAmount } from '../../src/utils/moneyValidation';
import { useToastStore } from '../../src/store/toastStore';

export default function BudgetFormModal() {
  const router = useRouter();
  const isOffline = useNetworkStore((state) => !state.isConnected);
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const params = useLocalSearchParams<{
    id?: string;
    categoryId?: string;
    categoryName?: string;
    amount?: string;
  }>();

  const currentMonth = new Date().getMonth() + 1;
  const currentYear = new Date().getFullYear();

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
    existingBudget?.category_id || params.categoryId || ''
  );
  const [amount, setAmount] = useState<string>(
    existingBudget?.budget_amount != null ? String(existingBudget.budget_amount) : params.amount ?? ''
  );
  const [notes, setNotes] = useState<string>(existingBudget?.notes ?? '');
  const [errors, setErrors] = useState<{ categoryId?: string; amount?: string }>({});

  const setBudgetMutation = useSetBudget();
  const deleteBudgetMutation = useDeleteBudget();

  useEffect(() => {
    if (existingBudget) {
      if (!selectedCategoryId && existingBudget.category_id) {
        setSelectedCategoryId(existingBudget.category_id);
      }
      if (!amount && existingBudget.budget_amount != null) {
        setAmount(String(existingBudget.budget_amount));
      }
      if (!notes && existingBudget.notes) {
        setNotes(existingBudget.notes);
      }
    }
  }, [existingBudget]);

  const validate = (): boolean => {
    const nextErrors: typeof errors = {};

    if (!selectedCategoryId) {
      nextErrors.categoryId = 'Please select an expense category.';
    }

    const amountErr = validateAmountText(amount, {
      label: 'Budget amount',
      min: 0.01,
      max: 999999999,
    });
    if (amountErr) {
      nextErrors.amount = amountErr;
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSave = () => {
    if (!validate()) return;

    const parsedAmount = parseValidatedAmount(amount);
    if (parsedAmount == null) return;

    setBudgetMutation.mutate(
      {
        category_id: selectedCategoryId,
        amount: parsedAmount,
        notes: notes.trim() || undefined,
        month: `${currentYear}-${String(currentMonth).padStart(2, '0')}`,
      },
      {
        onSuccess: () => {
          useToastStore.getState().showToast({
            type: 'success',
            title: isEdit ? 'Budget Updated' : 'Budget Created',
            message: 'Monthly spending target has been saved.',
          });
          router.back();
        },
        onError: (err: unknown) => {
          useToastStore.getState().showToast({
            type: 'error',
            title: 'Save Failed',
            message: getErrorMessage(err, 'Failed to save budget.'),
          });
        },
      }
    );
  };

  const handleDelete = () => {
    const budgetId = existingBudget?.id || params.id;
    if (!budgetId) return;

    useToastStore.getState().showConfirm({
      title: 'Remove Budget Limit',
      message: 'Remove this monthly spending limit? The category will return to an unbudgeted state.',
      confirmText: 'Remove Limit',
      isDestructive: true,
      onConfirm: () => {
        deleteBudgetMutation.mutate(budgetId, {
          onSuccess: () => {
            useToastStore.getState().showToast({
              type: 'success',
              title: 'Budget Removed',
              message: 'Category budget limit has been removed.',
            });
            router.back();
          },
          onError: (err: unknown) => {
            useToastStore.getState().showToast({
              type: 'error',
              title: 'Removal Failed',
              message: getErrorMessage(err, 'Failed to remove budget limit.'),
            });
          },
        });
      },
    });
  };

  return (
    <ModalSheet style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}
        style={{ flex: 1 }}
      >
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: colors.borderSubtle }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.headerTitle, { color: colors.textPrimary }]} numberOfLines={1}>
              {isEdit ? 'Edit Budget Limit' : 'Set Category Budget'}
            </Text>
            <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
              Monthly spending threshold
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => router.back()}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            style={styles.closeBtn}
            accessibilityRole="button"
            accessibilityLabel="Close modal"
          >
            <X size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        {isEdit && isOverviewLoading && !existingBudget ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={[styles.loadingText, { color: colors.textMuted }]}>
              Loading budget settings...
            </Text>
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={[
              styles.form,
              { paddingBottom: Math.max(insets.bottom + 24, 40) },
            ]}
            keyboardShouldPersistTaps="handled"
          >
            {/* Category Selector */}
            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Category</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.pillRow}
            >
              {expenseCategories.map((cat) => {
                const isSelected = selectedCategoryId === cat.id;
                return (
                  <TouchableOpacity
                    key={cat.id}
                    style={[
                      styles.pill,
                      {
                        backgroundColor: isSelected ? `${colors.primary}15` : colors.surface,
                        borderColor: isSelected ? colors.primary : colors.borderSubtle,
                      },
                    ]}
                    onPress={() => {
                      setSelectedCategoryId(cat.id || '');
                      if (errors.categoryId) setErrors((prev) => ({ ...prev, categoryId: undefined }));
                    }}
                    activeOpacity={0.7}
                  >
                    <View
                      style={[
                        styles.catDot,
                        { backgroundColor: cat.color || colors.primary },
                      ]}
                    />
                    <Text
                      style={[
                        styles.pillText,
                        { color: isSelected ? colors.textPrimary : colors.textSecondary },
                        isSelected && { fontWeight: '700' },
                      ]}
                    >
                      {cat.name ?? 'Category'}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
            {errors.categoryId && (
              <Text style={[styles.errorText, { color: colors.expense }]}>{errors.categoryId}</Text>
            )}

            {/* Monthly Limit Input */}
            <View style={{ marginTop: 12 }}>
              <Input
                label="Monthly Limit Amount"
                placeholder="0.00"
                value={amount}
                onChangeText={(val) => {
                  setAmount(val);
                  if (errors.amount) setErrors((prev) => ({ ...prev, amount: undefined }));
                }}
                keyboardType="decimal-pad"
                error={errors.amount}
              />
            </View>

            {/* Notes */}
            <View style={{ marginTop: 12 }}>
              <Input
                label="Notes (Optional)"
                placeholder="Purpose or spending guidelines for this category"
                value={notes}
                onChangeText={setNotes}
                multiline
                numberOfLines={2}
              />
            </View>

            {/* Actions */}
            <OfflineEditNotice message="Saving a budget needs a connection. Your existing budgets stay readable offline." />

            <View style={styles.buttonStack}>
              <Button
                title={isEdit ? 'Save Budget Changes' : 'Create Budget Target'}
                onPress={handleSave}
                loading={setBudgetMutation.isPending}
                disabled={setBudgetMutation.isPending || isOffline}
                variant="primary"
              />

              {isEdit && (existingBudget?.id || params.id) && (
                <TouchableOpacity
                  style={[
                    styles.deleteBtn,
                    { borderColor: `${colors.danger}30`, backgroundColor: `${colors.danger}0A` },
                    (deleteBudgetMutation.isPending || isOffline) && { opacity: 0.5 },
                  ]}
                  onPress={handleDelete}
                  disabled={deleteBudgetMutation.isPending || isOffline}
                  activeOpacity={0.7}
                >
                  <Trash2 size={15} color={colors.danger} />
                  <Text style={[styles.deleteBtnText, { color: colors.danger }]}>
                    {deleteBudgetMutation.isPending ? 'Removing...' : 'Remove Budget Limit'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </ScrollView>
        )}
      </KeyboardAvoidingView>
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerTitle: {
    ...typography.heading.md,
    fontWeight: '700',
  },
  headerSubtitle: {
    ...typography.body.xs,
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    padding: 4,
  },
  loadingContainer: {
    paddingVertical: 60,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    ...typography.body.sm,
    fontSize: 13,
  },
  form: {
    padding: 16,
    gap: 4,
  },
  fieldLabel: {
    ...typography.body.xs,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
  },
  pillRow: {
    flexDirection: 'row',
    gap: 8,
    paddingBottom: 4,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    gap: 6,
  },
  catDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  pillText: {
    ...typography.body.xs,
    fontSize: 12,
  },
  errorText: {
    ...typography.body.xs,
    fontSize: 11,
    marginTop: 4,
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
