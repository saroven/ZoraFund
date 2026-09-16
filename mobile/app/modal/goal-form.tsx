import React, { useState } from "react";
import React, { useState, useEffect } from "react";
import {
  View, Text, ScrollView, StyleSheet,
  TouchableOpacity, Alert, KeyboardAvoidingView, Platform,
  TouchableOpacity, Alert, KeyboardAvoidingView, Platform, ActivityIndicator,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { X, Trash2 } from "lucide-react-native";
import { useCreateGoal, useUpdateGoal, useDeleteGoal, useGoals } from "../../src/api/hooks/useGoals";
import { getErrorMessage } from "../../src/utils/errorMessage";
import { Input } from "../../src/components/ui/Input";
import { HeaderTag } from "../../src/components/ui/HeaderTag";
import { DatePicker } from "../../src/components/ui/DatePicker";
import { Button } from "../../src/components/ui/Button";
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { colors } from "../../src/theme/colors";
import { typography } from "../../src/theme/typography";

const PRIORITIES = [
  { label: 'LOW', value: 'low' },
  { label: 'MEDIUM', value: 'medium' },
  { label: 'HIGH', value: 'high' },
] as const;

const STATUSES = [
  { label: 'ACTIVE', value: 'active' },
  { label: 'COMPLETED', value: 'completed' },
  { label: 'PAUSED', value: 'paused' },
  { label: 'CANCELLED', value: 'cancelled' },
] as const;

export default function GoalFormModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = id != null && id !== "";

  const { data: goals = [] } = useGoals();
  const { data: goals = [], isLoading: goalsLoading } = useGoals();
  const existing = goals.find((g) => g.id === id);

  const [name, setName] = useState((existing as any)?.name ?? "");
  const [description, setDescription] = useState((existing as any)?.description ?? "");
  const [targetAmount, setTargetAmount] = useState(String(existing?.target_amount ?? ""));
  const [currentAmount, setCurrentAmount] = useState(String(existing?.current_amount ?? "0"));
  const [targetDate, setTargetDate] = useState(
    existing?.target_date ? existing.target_date.split('T')[0] : ""
  );
  const [priority, setPriority] = useState<string>((existing as any)?.priority ?? "medium");
  const [status, setStatus] = useState<string>((existing as any)?.status ?? "active");
  const [errors, setErrors] = useState<{ name?: string; targetAmount?: string }>({});

  useEffect(() => {
    if (existing) {
      setName((existing as any)?.name ?? "");
      setDescription((existing as any)?.description ?? "");
      if (existing.target_amount != null) setTargetAmount(String(existing.target_amount));
      if (existing.current_amount != null) setCurrentAmount(String(existing.current_amount));
      if (existing.target_date) setTargetDate(existing.target_date.split('T')[0]);
      if ((existing as any)?.priority) setPriority((existing as any).priority);
      if ((existing as any)?.status) setStatus((existing as any).status);
    }
  }, [existing]);

  const createMutation = useCreateGoal();
  const updateMutation = useUpdateGoal();
  const deleteMutation = useDeleteGoal();
  const isPending = createMutation.isPending || updateMutation.isPending || deleteMutation.isPending;

  const validate = () => {
    const newErrors: { name?: string; targetAmount?: string } = {};
    if (!name.trim()) newErrors.name = "Goal name is required.";
    const targetNum = Number(targetAmount);
    if (!targetAmount || isNaN(targetNum) || targetNum <= 0) {
      newErrors.targetAmount = "Enter a valid target amount greater than zero.";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (isPending) return;
    if (!name.trim()) return Alert.alert("Validation", "Goal name is required.");
    if (!targetAmount || isNaN(Number(targetAmount))) return Alert.alert("Validation", "Enter a valid target amount.");
    if (!validate()) return;

    const payload: any = {
      name: name.trim(),
      title: name.trim(),
      description: description.trim() || undefined,
      target_amount: Number(targetAmount),
      target_date: targetDate || undefined,
      priority,
    };

    if (isEdit) {
      // Opening balance is ledger-owned: only deposits move it. Never send
      // current_amount/status on create (backend forces 0/active).
      payload.current_amount = currentAmount ? Number(currentAmount) : 0;
      payload.status = status;
    }

    if (isEdit && id) {
      updateMutation.mutate(
        { id, payload },
        {
          onSuccess: () => router.back(),
          onError: (e: any) => Alert.alert("Error", getErrorMessage(e, "Failed to update goal.")),
        }
      );
    } else {
      createMutation.mutate(payload, {
        onSuccess: () => router.back(),
        onError: (e: any) => Alert.alert("Error", getErrorMessage(e, "Failed to create goal.")),
      });
    }
  };

  const handleDelete = () => {
    if (!id || isPending) return;
    Alert.alert(
      "Delete Goal",
      "Are you sure you want to delete this savings goal?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            deleteMutation.mutate(id, {
              onSuccess: () => router.back(),
              onError: (e: any) => Alert.alert("Error", getErrorMessage(e, "Failed to delete goal.")),
            });
          },
        },
      ]
    );
  };

  return (
    <ModalSheet style={styles.container}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 64 : 0}
      >
      <View style={styles.header}>
        <View>
          <HeaderTag label={isEdit ? "EDIT GOAL" : "NEW GOAL"} />
          <Text style={styles.headerTitle}>{isEdit ? "Update Savings Goal" : "New Savings Goal"}</Text>
        <View style={styles.header}>
          <View>
            <HeaderTag label={isEdit ? "EDIT GOAL" : "NEW GOAL"} />
            <Text style={styles.headerTitle}>{isEdit ? "Update Savings Goal" : "New Savings Goal"}</Text>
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
        <Input
          label="Goal Name"
          placeholder="e.g. Emergency Fund, New Car, Vacation"
          value={name}
          onChangeText={setName}
          autoFocus={!isEdit}
        />
        {isEdit && goalsLoading && !existing ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loadingText}>LOADING GOAL...</Text>
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={[
              styles.form,
              { paddingBottom: Math.max(insets.bottom + 20, 32) },
            ]}
            keyboardShouldPersistTaps="handled"
          >
            <Input
              label="Goal Name"
              placeholder="e.g. Emergency Fund, New Car, Vacation"
              value={name}
              onChangeText={(v) => {
                setName(v);
                if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
              }}
              error={errors.name}
              autoFocus={!isEdit}
            />

        <Input
          label="Description (optional)"
          placeholder="What are you saving for?"
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={2}
        />
            <Input
              label="Description (optional)"
              placeholder="What are you saving for?"
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={2}
            />

        <Input
          label="Target Amount"
          placeholder="50000"
          value={targetAmount}
          onChangeText={setTargetAmount}
          keyboardType="decimal-pad"
        />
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

        {isEdit ? (
          <Input
            label="Current Saved Amount"
            placeholder="0"
            value={currentAmount}
            onChangeText={setCurrentAmount}
            keyboardType="decimal-pad"
          />
        ) : null}

        <DatePicker
          label="Target Date"
          value={targetDate}
          onChange={setTargetDate}
          allowClear
          minimumDate={new Date()}
        />

        <Text style={styles.label}>Priority Level</Text>
        <View style={styles.chipRow}>
          {PRIORITIES.map((p) => {
            const isSelected = priority === p.value;
            return (
              <TouchableOpacity
                key={p.value}
                style={[styles.chip, isSelected && styles.chipActive]}
                onPress={() => setPriority(p.value)}
              >
                <Text style={[styles.chipText, isSelected && styles.chipTextActive]}>{p.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {isEdit && (
          <>
            <Text style={styles.label}>Goal Status</Text>
            <View style={styles.chipRow}>
              {STATUSES.map((s) => {
                const isSelected = status === s.value;
                return (
                  <TouchableOpacity
                    key={s.value}
                    style={[styles.chip, isSelected && styles.chipActive]}
                    onPress={() => setStatus(s.value)}
                  >
                    <Text style={[styles.chipText, isSelected && styles.chipTextActive]}>{s.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </>
        )}

        <View style={styles.buttonStack}>
          <Button
            title={isEdit ? "UPDATE GOAL" : "CREATE GOAL"}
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
              <Text style={styles.deleteBtnText}>DELETE GOAL</Text>
            </TouchableOpacity>
          )}

          <Button title="CANCEL" variant="outline" onPress={() => router.back()} />
        </View>
      </ScrollView>
      )}
      </KeyboardAvoidingView>
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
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
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 2, borderBottomColor: colors.border },
  headerSubtitle: { ...typography.monoPrimary.label, fontSize: 10, color: colors.primary, marginBottom: 2 },
  headerTitle: { ...typography.heading.lg, color: colors.textPrimary },
  form: { padding: 20, paddingBottom: 60 },
  label: { ...typography.monoPrimary.label, fontSize: 11, color: colors.textSecondary, marginBottom: 8, marginTop: 4 },
  chipRow: { flexDirection: 'row', gap: 8, marginBottom: 16, flexWrap: 'wrap' },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 2,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    ...typography.monoPrimary.label,
    fontSize: 11,
    color: colors.textMuted,
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  buttonStack: { marginTop: 20, gap: 10 },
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