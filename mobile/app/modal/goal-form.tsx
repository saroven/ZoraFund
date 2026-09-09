import React, { useState } from "react";
import {
  View, Text, ScrollView, StyleSheet,
  TouchableOpacity, Alert, KeyboardAvoidingView, Platform,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { X } from "lucide-react-native";
import { useCreateGoal, useUpdateGoal, useGoals } from "../../src/api/hooks/useGoals";
import { Input } from "../../src/components/ui/Input";
import { Button } from "../../src/components/ui/Button";
import { colors } from "../../src/theme/colors";

export default function GoalFormModal() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = id != null && id !== "";

  const { data: goals = [] } = useGoals();
  const existing = goals.find((g) => g.id === id);

  const [title, setTitle] = useState(existing?.title ?? "");
  const [targetAmount, setTargetAmount] = useState(String(existing?.target_amount ?? ""));
  const [targetDate, setTargetDate] = useState(existing?.target_date ?? "");

  const createMutation = useCreateGoal();
  const updateMutation = useUpdateGoal();
  const isPending = createMutation.isPending || updateMutation.isPending;

  const handleSubmit = () => {
    if (!title.trim()) return Alert.alert("Validation", "Goal title is required.");
    if (!targetAmount || isNaN(Number(targetAmount))) return Alert.alert("Validation", "Enter a valid target amount.");
    if (!isEdit && !targetDate) return Alert.alert("Validation", "Target date is required (YYYY-MM-DD).");

    const payload = {
      title: title.trim(),
      target_amount: Number(targetAmount),
      target_date: targetDate,
    };

    if (isEdit && id) {
      updateMutation.mutate(
        { id, payload },
        {
          onSuccess: () => router.back(),
          onError: (e: any) => Alert.alert("Error", e.message),
        }
      );
    } else {
      createMutation.mutate(payload as any, {
        onSuccess: () => router.back(),
        onError: (e: any) => Alert.alert("Error", e.message),
      });
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={styles.handle} />
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{isEdit ? "Edit Goal" : "New Savings Goal"}</Text>
        <TouchableOpacity onPress={() => router.back()} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <X size={22} color={colors.textMuted} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
        <Input
          label="Goal Title"
          placeholder="e.g. Emergency Fund, New Car, Vacation"
          value={title}
          onChangeText={setTitle}
        />
        <Input
          label="Target Amount"
          placeholder="50000"
          value={targetAmount}
          onChangeText={setTargetAmount}
          keyboardType="decimal-pad"
        />
        <Input
          label="Target Date (YYYY-MM-DD)"
          placeholder="2027-12-31"
          value={targetDate}
          onChangeText={setTargetDate}
        />

        <Button
          title={isEdit ? "Update Goal" : "Create Goal"}
          onPress={handleSubmit}
          loading={isPending}
          style={{ marginTop: 8 }}
        />
        <Button title="Cancel" variant="outline" onPress={() => router.back()} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  handle: { width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border, alignSelf: "center", marginTop: 12, marginBottom: 8 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
  headerTitle: { fontSize: 18, fontWeight: "700", color: colors.textPrimary },
  form: { padding: 20, paddingBottom: 60 },
});