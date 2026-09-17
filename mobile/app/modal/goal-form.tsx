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
import { useCreateGoal, useUpdateGoal, useDeleteGoal, useGoals } from '../../src/api/hooks/useGoals';
import type { Schemas } from '../../src/api/client';
import { getErrorMessage } from '../../src/utils/errorMessage';
import { validateAmountText, parseValidatedAmount } from '../../src/utils/moneyValidation';
import { Input } from '../../src/components/ui/Input';
import { DatePicker } from '../../src/components/ui/DatePicker';
import { Button } from '../../src/components/ui/Button';
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { useTheme } from '../../src/theme/useTheme';
import { typography } from '../../src/theme/typography';
import { useToastStore } from '../../src/store/toastStore';

const PRIORITIES = [
  { label: 'Low', value: 'low' },
  { label: 'Medium', value: 'medium' },
  { label: 'High', value: 'high' },
] as const;

const STATUSES = [
  { label: 'Active', value: 'active' },
  { label: 'Completed', value: 'completed' },
  { label: 'Paused', value: 'paused' },
] as const;

export default function GoalFormModal() {
  const router = useRouter();
  const isOffline = useNetworkStore((state) => !state.isConnected);
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = id != null && id !== '';

  const { data: goals = [], isLoading: goalsLoading } = useGoals();
  const existing = goals.find((g) => g.id === id);

  const [name, setName] = useState(existing?.name ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [targetAmount, setTargetAmount] = useState(String(existing?.target_amount ?? ''));
  const [currentAmount, setCurrentAmount] = useState(String(existing?.current_amount ?? '0'));
  const [targetDate, setTargetDate] = useState(
    existing?.target_date ? existing.target_date.split('T')[0] : ''
  );
  const [priority, setPriority] = useState<string>(existing?.priority ?? 'medium');
  const [status, setStatus] = useState<string>(existing?.status ?? 'active');
  const [errors, setErrors] = useState<{ name?: string; targetAmount?: string; currentAmount?: string }>({});

  useEffect(() => {
    if (existing) {
      setName(existing?.name ?? '');
      setDescription(existing?.description ?? '');
      if (existing.target_amount != null) setTargetAmount(String(existing.target_amount));
      if (existing.current_amount != null) setCurrentAmount(String(existing.current_amount));
      if (existing.target_date) setTargetDate(existing.target_date.split('T')[0]);
      if (existing.priority) setPriority(existing.priority);
      if (existing.status) setStatus(existing.status);
    }
  }, [existing]);

  const createGoal = useCreateGoal();
  const updateGoal = useUpdateGoal();
  const deleteGoal = useDeleteGoal();

  const validate = (): boolean => {
    const nextErrors: typeof errors = {};
    if (!name.trim()) nextErrors.name = 'Goal name is required.';

    const targetErr = validateAmountText(targetAmount, {
      label: 'Target amount',
      min: 1,
    });
    if (targetErr) nextErrors.targetAmount = targetErr;

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSave = () => {
    if (!validate()) return;

    const parsedTarget = parseValidatedAmount(targetAmount);
    if (parsedTarget == null) return;

    if (isEdit && id) {
      updateGoal.mutate(
        {
          id,
          payload: {
            name: name.trim(),
            description: description.trim() || undefined,
            target_amount: parsedTarget,
            target_date: targetDate || undefined,
          },
        },
        {
          onSuccess: () => {
            useToastStore.getState().showToast({
              type: 'success',
              title: 'Goal Updated',
              message: `"${name.trim()}" was updated successfully.`,
            });
            router.back();
          },
          onError: (e: unknown) =>
            useToastStore.getState().showToast({
              type: 'error',
              title: 'Update Failed',
              message: getErrorMessage(e, 'Failed to update goal.'),
            }),
        }
      );
    } else {
      createGoal.mutate(
        {
          name: name.trim(),
          description: description.trim() || undefined,
          target_amount: parsedTarget,
          current_amount: currentAmount.trim() ? parseValidatedAmount(currentAmount) : undefined,
          target_date: targetDate || undefined,
          priority: (priority as Schemas['StoreGoalRequest']['priority']) || undefined,
        },
        {
          onSuccess: () => {
            useToastStore.getState().showToast({
              type: 'success',
              title: 'Goal Created',
              message: `"${name.trim()}" was created successfully.`,
            });
            router.back();
          },
          onError: (e: unknown) =>
            useToastStore.getState().showToast({
              type: 'error',
              title: 'Creation Failed',
              message: getErrorMessage(e, 'Failed to create goal.'),
            }),
        }
      );
    }
  };

  const handleDelete = () => {
    if (!id) return;
    useToastStore.getState().showConfirm({
      title: 'Delete Savings Goal',
      message: `Delete "${existing?.name || 'this goal'}"? Stored balance history will be cleared.`,
      confirmText: 'Delete Goal',
      isDestructive: true,
      onConfirm: () => {
        deleteGoal.mutate(id, {
          onSuccess: () => {
            useToastStore.getState().showToast({
              type: 'success',
              title: 'Goal Deleted',
              message: 'Goal was successfully removed.',
            });
            router.back();
          },
          onError: (e: unknown) =>
            useToastStore.getState().showToast({
              type: 'error',
              title: 'Delete Failed',
              message: getErrorMessage(e, 'Failed to delete goal.'),
            }),
        });
      },
    });
  };

  const isSaving = createGoal.isPending || updateGoal.isPending;

  return (
    <ModalSheet style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}
      >
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: colors.borderSubtle }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.headerTitle, { color: colors.textPrimary }]} numberOfLines={1}>
              {isEdit ? 'Edit Savings Goal' : 'New Savings Goal'}
            </Text>
            <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
              Target milestone & deposit pace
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

        {isEdit && goalsLoading && !existing ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={[styles.loadingText, { color: colors.textMuted }]}>Loading goal details...</Text>
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={[
              styles.form,
              { paddingBottom: Math.max(insets.bottom + 24, 40) },
            ]}
            keyboardShouldPersistTaps="handled"
          >
            <Input
              label="Goal Name"
              placeholder="e.g. Emergency Reserve, Down Payment"
              value={name}
              onChangeText={(v) => {
                setName(v);
                if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
              }}
              error={errors.name}
              autoFocus={!isEdit}
            />

            <View style={{ marginTop: 12 }}>
              <Input
                label="Target Amount"
                placeholder="50000"
                value={targetAmount}
                onChangeText={(v) => {
                  setTargetAmount(v);
                  if (errors.targetAmount) setErrors((prev) => ({ ...prev, targetAmount: undefined }));
                }}
                error={errors.targetAmount}
                keyboardType="decimal-pad"
              />
            </View>

            {isEdit ? (
              <View style={{ marginTop: 12 }}>
                <Input
                  label="Current Saved Amount"
                  placeholder="0"
                  value={currentAmount}
                  onChangeText={(v) => {
                    setCurrentAmount(v);
                    if (errors.currentAmount) setErrors((prev) => ({ ...prev, currentAmount: undefined }));
                  }}
                  error={errors.currentAmount}
                  keyboardType="decimal-pad"
                />
              </View>
            ) : null}

            <View style={{ marginTop: 12 }}>
              <DatePicker
                label="Target Completion Date"
                value={targetDate}
                onChange={setTargetDate}
                allowClear
                minimumDate={new Date()}
              />
            </View>

            {/* Priority Selector */}
            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Priority Level</Text>
            <View style={styles.chipRow}>
              {PRIORITIES.map((p) => {
                const isSelected = priority === p.value;
                return (
                  <TouchableOpacity
                    key={p.value}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: isSelected ? `${colors.primary}15` : colors.surface,
                        borderColor: isSelected ? colors.primary : colors.borderSubtle,
                      },
                    ]}
                    onPress={() => setPriority(p.value)}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: isSelected ? colors.textPrimary : colors.textSecondary },
                        isSelected && { fontWeight: '700' },
                      ]}
                    >
                      {p.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Status (if editing) */}
            {isEdit && (
              <>
                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Goal Status</Text>
                <View style={styles.chipRow}>
                  {STATUSES.map((s) => {
                    const isSelected = status === s.value;
                    return (
                      <TouchableOpacity
                        key={s.value}
                        style={[
                          styles.chip,
                          {
                            backgroundColor: isSelected ? `${colors.primary}15` : colors.surface,
                            borderColor: isSelected ? colors.primary : colors.borderSubtle,
                          },
                        ]}
                        onPress={() => setStatus(s.value)}
                        activeOpacity={0.7}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            { color: isSelected ? colors.textPrimary : colors.textSecondary },
                            isSelected && { fontWeight: '700' },
                          ]}
                        >
                          {s.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </>
            )}

            <View style={{ marginTop: 12 }}>
              <Input
                label="Description (Optional)"
                placeholder="Milestone notes or purpose"
                value={description}
                onChangeText={setDescription}
                multiline
                numberOfLines={2}
              />
            </View>

            {/* Action Buttons */}
            <OfflineEditNotice message="Saving a goal needs a connection. Your existing goals stay readable offline." />

            <View style={styles.buttonStack}>
              <Button
                title={isEdit ? 'Save Goal Changes' : 'Create Savings Goal'}
                onPress={handleSave}
                loading={isSaving}
                disabled={isSaving || isOffline}
                variant="primary"
              />

              {isEdit && (
                <TouchableOpacity
                  style={[
                    styles.deleteBtn,
                    { borderColor: `${colors.danger}30`, backgroundColor: `${colors.danger}0A` },
                    (deleteGoal.isPending || isOffline) && { opacity: 0.5 },
                  ]}
                  onPress={handleDelete}
                  disabled={deleteGoal.isPending || isOffline}
                  activeOpacity={0.7}
                >
                  <Trash2 size={15} color={colors.danger} />
                  <Text style={[styles.deleteBtnText, { color: colors.danger }]}>
                    {deleteGoal.isPending ? 'Removing...' : 'Delete Savings Goal'}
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
    marginTop: 14,
    marginBottom: 8,
  },
  chipRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  chipText: {
    ...typography.body.xs,
    fontSize: 12,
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