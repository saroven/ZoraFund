import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Trash2, ChevronDown, ChevronUp } from 'lucide-react-native';
import { useCreateGoal, useUpdateGoal, useDeleteGoal, useGoals } from '../../src/api/hooks/useGoals';
import type { Schemas } from '../../src/api/client';
import { getErrorMessage } from '../../src/utils/errorMessage';
import { validateAmountText, parseValidatedAmount } from '../../src/utils/moneyValidation';
import { Input } from '../../src/components/ui/Input';
import { DatePicker } from '../../src/components/ui/DatePicker';
import { Button } from '../../src/components/ui/Button';
import { FormModalShell } from '../../src/components/ui/FormModalShell';
import { useTheme } from '../../src/theme/useTheme';
import { useTranslation } from '../../src/store/languageStore';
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
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = id != null && id !== '';
  const [showMoreOptions, setShowMoreOptions] = useState(false);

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
      const extraFields = {
        priority: (priority as Schemas['StoreGoalRequest']['priority']) || undefined,
        status: status || undefined,
      };
      updateGoal.mutate(
        {
          id,
          payload: {
            name: name.trim(),
            description: description.trim() || undefined,
            target_amount: parsedTarget,
            target_date: targetDate || undefined,
            ...extraFields,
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
    <FormModalShell
      title={isEdit ? t('form.goal.editTitle') : t('form.goal.addTitle')}
      subtitle={t('form.goal.subtitle')}
      onClose={() => router.back()}
      isLoading={isEdit && goalsLoading && !existing}
      loadingText={t('common.loading')}
      insetsBottom={insets.bottom}
    >
            <Input
              label={t('form.goal.nameLabel')}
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
                label={t('form.goal.targetLabel')}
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
                  label={t('form.goal.savedLabel')}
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
                label={t('form.goal.targetDateLabel')}
                value={targetDate}
                onChange={setTargetDate}
                allowClear
                minimumDate={new Date()}
              />
            </View>

            <TouchableOpacity
              style={[styles.moreToggle, { borderColor: colors.borderSubtle, backgroundColor: colors.surface }]}
              onPress={() => setShowMoreOptions((prev) => !prev)}
              activeOpacity={0.7}
            >
              {showMoreOptions ? (
                <ChevronUp size={15} color={colors.primary} />
              ) : (
                <ChevronDown size={15} color={colors.primary} />
              )}
              <Text style={[styles.moreToggleText, { color: colors.primary }]}>
                {showMoreOptions ? t('common.hideMoreOptions') : t('form.goal.moreOptions')}
              </Text>
            </TouchableOpacity>

            {showMoreOptions && (
              <>
                {/* Priority Selector */}
                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>{t('form.goal.priorityLabel')}</Text>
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
              </>
            )}

            {/* Action Buttons */}
            <View style={styles.buttonStack}>
              <Button
                title={isEdit ? t('form.goal.saveBtn') : t('form.goal.createBtn')}
                onPress={handleSave}
                loading={isSaving}
                disabled={isSaving}
                variant="primary"
              />

              {isEdit && (
                <TouchableOpacity
                  style={[
                    styles.deleteBtn,
                    { borderColor: `${colors.danger}30`, backgroundColor: `${colors.danger}0A` },
                    deleteGoal.isPending && { opacity: 0.5 },
                  ]}
                  onPress={handleDelete}
                  disabled={deleteGoal.isPending}
                  activeOpacity={0.7}
                >
                  <Trash2 size={15} color={colors.danger} />
                  <Text style={[styles.deleteBtnText, { color: colors.danger }]}>
                    {deleteGoal.isPending ? t('common.loading') : t('form.goal.deleteBtn')}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
    </FormModalShell>
  );
}

const styles = StyleSheet.create({
  fieldLabel: {
    ...typography.body.xs,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 14,
    marginBottom: 8,
  },
  moreToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 6,
    borderWidth: 1,
    marginTop: 14,
  },
  moreToggleText: {
    ...typography.body.sm,
    fontSize: 12,
    fontWeight: '600',
  },
  chipRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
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