import React, { useState } from "react";
import {
  View, Text, ScrollView, StyleSheet,
  TouchableOpacity, Alert, KeyboardAvoidingView, Platform,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { X } from "lucide-react-native";
import { useCreateRecurring, useUpdateRecurring, useRecurring } from "../../src/api/hooks/useRecurring";
import { getErrorMessage } from "../../src/utils/errorMessage";
import { Input } from "../../src/components/ui/Input";
import { Button } from "../../src/components/ui/Button";
import { colors } from "../../src/theme/colors";
import { typography } from "../../src/theme/typography";

const FREQUENCIES = ["daily", "weekly", "biweekly", "monthly", "quarterly", "yearly"] as const;

export default function RecurringFormModal() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = id != null && id !== "";

  const { data: items = [] } = useRecurring();
  const existing = items.find((r) => r.id === id);

  const [name, setName] = useState((existing as any)?.name ?? existing?.title ?? "");
  const [type, setType] = useState<string>((existing as any)?.type ?? "expense");
  const [amount, setAmount] = useState(String(existing?.amount ?? ""));
  const [frequency, setFrequency] = useState<string>(existing?.frequency ?? "monthly");
  const [nextDueDate, setNextDueDate] = useState(existing?.next_due_date ?? "");
  const [accountId, setAccountId] = useState("");
  const [categoryId, setCategoryId] = useState("");

  const createMutation = useCreateRecurring();
  const updateMutation = useUpdateRecurring();
  const isPending = createMutation.isPending || updateMutation.isPending;

  const handleSubmit = () => {
    if (!name.trim()) return Alert.alert("Validation", "Name is required.");
    if (!amount || isNaN(Number(amount))) return Alert.alert("Validation", "Enter a valid amount.");
    if (!isEdit) {
      if (!nextDueDate) return Alert.alert("Validation", "Next due date is required.");
    }

    if (isEdit && id) {
      updateMutation.mutate(
        {
          id,
          payload: {
            title: name.trim(),
            amount: Number(amount),
            frequency: frequency as any,
            next_due_date: nextDueDate || undefined,
          } as any,
        },
        {
          onSuccess: () => router.back(),
          onError: (e: any) => Alert.alert("Error", getErrorMessage(e, "Failed to update recurring rule.")),
        }
      );
    } else {
      createMutation.mutate(
        {
          name: name.trim(),
          title: name.trim(),
          type: type as any,
          amount: Number(amount),
          frequency: frequency as any,
          next_due_date: nextDueDate,
          account_id: accountId.trim() || undefined,
          category_id: categoryId.trim() || undefined,
        } as any,
        {
          onSuccess: () => router.back(),
          onError: (e: any) => Alert.alert("Error", getErrorMessage(e, "Failed to create recurring rule.")),
        }
      );
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={styles.handle} />
      <View style={styles.header}>
        <View>
          <Text style={styles.headerSubtitle}>[ {isEdit ? "EDIT RULE" : "NEW RULE"} ]</Text>
          <Text style={styles.headerTitle}>{isEdit ? "Update Recurring Rule" : "Create Recurring Rule"}</Text>
        </View>
        <TouchableOpacity onPress={() => router.back()} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <X size={22} color={colors.textMuted} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
        <Input
          label="Rule Name"
          placeholder="e.g. Netflix, Rent, Salary"
          value={name}
          onChangeText={setName}
        />

        <Text style={styles.label}>Transaction Type</Text>
        <View style={styles.chipRow}>
          {["expense", "income"].map((t) => (
            <TouchableOpacity
              key={t}
              style={[styles.chip, type === t && styles.chipActive]}
              onPress={() => setType(t)}
            >
              <Text style={[styles.chipText, type === t && styles.chipTextActive]}>
                {t.toUpperCase()}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Input
          label="Amount"
          placeholder="1200"
          value={amount}
          onChangeText={setAmount}
          keyboardType="decimal-pad"
        />

        <Text style={styles.label}>Frequency</Text>
        <View style={styles.chipRow}>
          {FREQUENCIES.map((f) => (
            <TouchableOpacity
              key={f}
              style={[styles.chip, frequency === f && styles.chipActive]}
              onPress={() => setFrequency(f)}
            >
              <Text style={[styles.chipText, frequency === f && styles.chipTextActive]}>
                {f.toUpperCase()}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Input
          label="Next Due Date (YYYY-MM-DD)"
          placeholder="2026-10-01"
          value={nextDueDate}
          onChangeText={setNextDueDate}
        />

        {!isEdit && (
          <>
            <Input
              label="Account ID (UUID)"
              placeholder="Account UUID from Accounts screen"
              value={accountId}
              onChangeText={setAccountId}
              autoCapitalize="none"
            />
            <Input
              label="Category ID (UUID)"
              placeholder="Category UUID from Categories"
              value={categoryId}
              onChangeText={setCategoryId}
              autoCapitalize="none"
            />
          </>
        )}

        <View style={styles.buttonStack}>
          <Button
            title={isEdit ? "UPDATE RULE" : "CREATE RULE"}
            onPress={handleSubmit}
            loading={isPending}
          />
          <Button title="CANCEL" variant="outline" onPress={() => router.back()} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  handle: { width: 36, height: 3, backgroundColor: colors.border, alignSelf: "center", marginTop: 12, marginBottom: 8 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 2, borderBottomColor: colors.border },
  headerSubtitle: { ...typography.monoPrimary.label, fontSize: 10, color: colors.primary, marginBottom: 2 },
  headerTitle: { ...typography.display.md, fontSize: 20, color: colors.textPrimary },
  form: { padding: 20, paddingBottom: 60 },
  label: { ...typography.monoPrimary.label, fontSize: 11, color: colors.textSecondary, marginBottom: 8, marginTop: 4 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 16 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 2, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { ...typography.monoPrimary.label, fontSize: 11, color: colors.textMuted },
  chipTextActive: { color: "#FFFFFF" },
  buttonStack: { marginTop: 16, gap: 10 },
});