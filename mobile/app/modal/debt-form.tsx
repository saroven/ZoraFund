import React, { useState } from "react";
import {
  View, Text, ScrollView, StyleSheet,
  TouchableOpacity, Alert, KeyboardAvoidingView, Platform,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { X } from "lucide-react-native";
import { useCreateDebt, useUpdateDebt, useDebts } from "../../src/api/hooks/useDebts";
import { getErrorMessage } from "../../src/utils/errorMessage";
import { Input } from "../../src/components/ui/Input";
import { Button } from "../../src/components/ui/Button";
import { colors } from "../../src/theme/colors";

const DEBT_TYPES = [
  { label: "Loan", value: "personal_loan" },
  { label: "Card", value: "credit_card" },
  { label: "Mortgage", value: "mortgage" },
  { label: "Auto", value: "car_loan" },
  { label: "Student", value: "student_loan" },
  { label: "Other", value: "other" },
] as const;

export default function DebtFormModal() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = id != null && id !== "";

  const { data: debts = [] } = useDebts();
  const existing = debts.find((d) => d.id === id);

  const [name, setName] = useState(existing?.name ?? "");
  const [type, setType] = useState<string>((existing as any)?.type ?? "personal_loan");
  const [totalAmount, setTotalAmount] = useState(String((existing as any)?.total_amount ?? existing?.original_balance ?? ""));
  const [currentBalance, setCurrentBalance] = useState(String(existing?.current_balance ?? ""));
  const [interestRate, setInterestRate] = useState(String(existing?.interest_rate ?? ""));
  const [minimumPayment, setMinimumPayment] = useState(String(existing?.minimum_payment ?? ""));
  const [dueDay, setDueDay] = useState(String(existing?.due_day ?? ""));

  const createMutation = useCreateDebt();
  const updateMutation = useUpdateDebt();
  const isPending = createMutation.isPending || updateMutation.isPending;

  const handleSubmit = () => {
    if (!name.trim()) return Alert.alert("Validation", "Name is required.");
    if (!currentBalance || isNaN(Number(currentBalance))) return Alert.alert("Validation", "Enter a valid current balance.");
    if (!isEdit && (!interestRate || isNaN(Number(interestRate)))) return Alert.alert("Validation", "Interest rate is required.");
    if (!isEdit && (!minimumPayment || isNaN(Number(minimumPayment)))) return Alert.alert("Validation", "Minimum payment is required.");

    const total = Number(totalAmount) || Number(currentBalance);
    const payload = {
      name: name.trim(),
      type,
      total_amount: total,
      original_balance: total,
      current_balance: Number(currentBalance),
      interest_rate: Number(interestRate) || 0,
      minimum_payment: Number(minimumPayment) || 0,
      ...(dueDay ? { due_day: Number(dueDay) } : {}),
    };

    if (isEdit && id) {
      updateMutation.mutate(
        { id, payload: payload as any },
        {
          onSuccess: () => router.back(),
          onError: (e: any) => Alert.alert("Error", getErrorMessage(e, "Failed to update debt.")),
        }
      );
    } else {
      createMutation.mutate(payload as any, {
        onSuccess: () => router.back(),
        onError: (e: any) => Alert.alert("Error", getErrorMessage(e, "Failed to add debt.")),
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
        <Text style={styles.headerTitle}>{isEdit ? "Edit Debt" : "Add Debt"}</Text>
        <TouchableOpacity onPress={() => router.back()} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <X size={22} color={colors.textMuted} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
        <Input
          label="Creditor / Debt Name"
          placeholder="e.g. BRAC Bank, Credit Card, Student Loan"
          value={name}
          onChangeText={setName}
        />

        <Text style={styles.label}>Debt Type</Text>
        <View style={styles.chipRow}>
          {DEBT_TYPES.map((t) => (
            <TouchableOpacity
              key={t.value}
              style={[styles.chip, type === t.value && styles.chipActive]}
              onPress={() => setType(t.value)}
            >
              <Text style={[styles.chipText, type === t.value && styles.chipTextActive]}>
                {t.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Input
          label="Current Balance"
          placeholder="150000"
          value={currentBalance}
          onChangeText={setCurrentBalance}
          keyboardType="decimal-pad"
        />
        <Input
          label="Total Amount / Original Balance (optional)"
          placeholder="200000"
          value={totalAmount}
          onChangeText={setTotalAmount}
          keyboardType="decimal-pad"
        />
        <Input
          label="Interest Rate (%)"
          placeholder="12.5"
          value={interestRate}
          onChangeText={setInterestRate}
          keyboardType="decimal-pad"
        />
        <Input
          label="Minimum Payment"
          placeholder="5000"
          value={minimumPayment}
          onChangeText={setMinimumPayment}
          keyboardType="decimal-pad"
        />
        <Input
          label="Payment Due Day (1-31, optional)"
          placeholder="15"
          value={dueDay}
          onChangeText={setDueDay}
          keyboardType="number-pad"
        />

        <Button
          title={isEdit ? "Update Debt" : "Add Debt"}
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
  label: { fontSize: 13, fontWeight: "600", color: colors.textSecondary, marginBottom: 8, marginTop: 4 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 16 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 13, fontWeight: "600", color: colors.textMuted },
  chipTextActive: { color: "#090D16" },
});