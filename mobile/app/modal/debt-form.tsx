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
import { useCreateDebt, useUpdateDebt, useDeleteDebt, useDebts } from "../../src/api/hooks/useDebts";
import { useAccounts } from "../../src/api/hooks/useAccounts";
import { getErrorMessage } from "../../src/utils/errorMessage";
import { Input } from "../../src/components/ui/Input";
import { DatePicker } from "../../src/components/ui/DatePicker";
import { HeaderTag } from "../../src/components/ui/HeaderTag";
import { Button } from "../../src/components/ui/Button";
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { colors } from "../../src/theme/colors";
import { typography } from "../../src/theme/typography";

const DEBT_TYPES = [
  { label: "CARD", value: "credit_card" },
  { label: "PERSONAL", value: "personal_loan" },
  { label: "MORTGAGE", value: "mortgage" },
  { label: "AUTO", value: "car_loan" },
  { label: "STUDENT", value: "student_loan" },
  { label: "OTHER", value: "other" },
] as const;

const DEBT_STATUSES = [
  { label: "ACTIVE", value: "active" },
  { label: "PAID OFF", value: "paid_off" },
  { label: "PAUSED", value: "paused" },
] as const;

export default function DebtFormModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = id != null && id !== "";

  const { data: debts = [] } = useDebts();
  const { data: debts = [], isLoading: debtsLoading } = useDebts();
  const existing = debts.find((d) => d.id === id);

  const [name, setName] = useState(existing?.name ?? "");
  const [type, setType] = useState<string>((existing as any)?.type ?? "credit_card");
  const [lenderName, setLenderName] = useState((existing as any)?.lender_name ?? "");
  const [totalAmount, setTotalAmount] = useState(String((existing as any)?.total_amount ?? existing?.original_balance ?? ""));
  const [currentBalance, setCurrentBalance] = useState(String((existing as any)?.current_balance ?? existing?.original_balance ?? (existing as any)?.balance ?? ""));
  const [interestRate, setInterestRate] = useState(String(existing?.interest_rate ?? ""));
  const [minimumPayment, setMinimumPayment] = useState(String(existing?.minimum_payment ?? ""));
  const [nextPaymentDate, setNextPaymentDate] = useState(
    ((existing as any)?.next_payment_date ?? "") as string
  );
  const [startDate, setStartDate] = useState(((existing as any)?.start_date ?? "") as string);
  const [tenureMonths, setTenureMonths] = useState(String((existing as any)?.tenure_months ?? ""));
  const [status, setStatus] = useState<string>((existing as any)?.status ?? "active");
  const [notes, setNotes] = useState((existing as any)?.notes ?? "");
  const [accountId, setAccountId] = useState(
    ((existing as any)?.linked_account_id ?? (existing as any)?.account_id ?? "") as string
  );
  const [errors, setErrors] = useState<{ name?: string; currentBalance?: string }>({});

  useEffect(() => {
    if (existing) {
      setName(existing.name ?? "");
      if ((existing as any).type) setType((existing as any).type);
      if ((existing as any).lender_name != null) setLenderName((existing as any).lender_name);
      if ((existing as any).total_amount != null || existing.original_balance != null) {
        setTotalAmount(String((existing as any).total_amount ?? existing.original_balance ?? ""));
      }
      if ((existing as any).current_balance != null || existing.original_balance != null) {
        setCurrentBalance(String((existing as any).current_balance ?? existing.original_balance ?? ""));
      }
      if (existing.interest_rate != null) setInterestRate(String(existing.interest_rate));
      if (existing.minimum_payment != null) setMinimumPayment(String(existing.minimum_payment));
      if ((existing as any).next_payment_date) setNextPaymentDate(String((existing as any).next_payment_date));
      if ((existing as any).start_date) setStartDate(String((existing as any).start_date));
      if ((existing as any).tenure_months != null) setTenureMonths(String((existing as any).tenure_months));
      if ((existing as any).status) setStatus((existing as any).status);
      if ((existing as any).notes != null) setNotes((existing as any).notes);
      if ((existing as any).linked_account_id || (existing as any).account_id) {
        setAccountId(String((existing as any).linked_account_id ?? (existing as any).account_id));
      }
    }
  }, [existing]);

  const { data: accountsData } = useAccounts();
  const accounts = Array.isArray((accountsData as any)?.accounts) ? (accountsData as any).accounts : [];

  const createMutation = useCreateDebt();
  const updateMutation = useUpdateDebt();
  const deleteMutation = useDeleteDebt();
  const isPending = createMutation.isPending || updateMutation.isPending || deleteMutation.isPending;

  const validate = () => {
    const newErrors: { name?: string; currentBalance?: string } = {};
    if (!name.trim()) newErrors.name = "Name is required.";
    if (!currentBalance || isNaN(Number(currentBalance)) || Number(currentBalance) < 0) {
      newErrors.currentBalance = "Enter a valid current balance.";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (isPending) return;
    if (!name.trim()) return Alert.alert("Validation", "Name is required.");
    if (!currentBalance || isNaN(Number(currentBalance))) {
      return Alert.alert("Validation", "Enter a valid current balance.");
    }
    if (!validate()) return;

    const basePayload: any = {
      name: name.trim(),
      type,
      lender_name: lenderName.trim() || undefined,
      total_amount: totalAmount ? Number(totalAmount) : Number(currentBalance),
      interest_rate: interestRate ? Number(interestRate) : 0,
      minimum_payment: minimumPayment ? Number(minimumPayment) : 0,
      next_payment_date: nextPaymentDate || undefined,
      start_date: startDate || undefined,
      tenure_months: tenureMonths ? Number(tenureMonths) : undefined,
      notes: notes.trim() || undefined,
    };

    if (isEdit && id) {
      // current_balance + account_id are create-only / ledger-owned: never send on update
      // (mirrors web Debts/Index.tsx editPayload stripping + UpdateDebtRequest rules).
      updateMutation.mutate(
        { id, payload: { ...basePayload, status } },
        {
          onSuccess: () => router.back(),
          onError: (e: any) => Alert.alert("Error", getErrorMessage(e, "Failed to update debt.")),
        }
      );
    } else {
      createMutation.mutate(
        {
          ...basePayload,
          current_balance: Number(currentBalance),
          account_id: accountId || undefined,
        },
        {
          onSuccess: () => router.back(),
          onError: (e: any) => Alert.alert("Error", getErrorMessage(e, "Failed to add debt.")),
        }
      );
    }
  };

  const handleDelete = () => {
    if (!id || isPending) return;
    Alert.alert(
      "Delete Debt",
      "Are you sure you want to delete this debt account?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            deleteMutation.mutate(id, {
              onSuccess: () => router.back(),
              onError: (e: any) => Alert.alert("Error", getErrorMessage(e, "Failed to delete debt.")),
            });
          },
        },
      ]
    );
  };

  return (
    <ModalSheet style={styles.container}>
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={{ flex: 1 }}
    >
      <View style={styles.header}>
        <View>
          <HeaderTag label={isEdit ? "EDIT DEBT" : "ADD DEBT"} />
          <Text style={styles.headerTitle}>{isEdit ? "Update Debt Account" : "New Debt Account"}</Text>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 64 : 0}
        style={{ flex: 1 }}
      >
        <View style={styles.header}>
          <View>
            <HeaderTag label={isEdit ? "EDIT DEBT" : "ADD DEBT"} />
            <Text style={styles.headerTitle}>{isEdit ? "Update Debt Account" : "New Debt Account"}</Text>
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
          label="Creditor / Debt Name"
          placeholder="e.g. BRAC Bank Credit Card, Student Loan"
          value={name}
          onChangeText={setName}
          autoFocus={!isEdit}
        />
        {isEdit && debtsLoading && !existing ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loadingText}>LOADING DEBT...</Text>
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
              label="Creditor / Debt Name"
              placeholder="e.g. BRAC Bank Credit Card, Student Loan"
              value={name}
              onChangeText={(v) => {
                setName(v);
                if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
              }}
              error={errors.name}
              autoFocus={!isEdit}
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
          label="Lender / Institution (optional)"
          placeholder="e.g. Standard Chartered, Chase"
          value={lenderName}
          onChangeText={setLenderName}
        />

        <Input
          label="Total / Original Principal"
          placeholder="200000"
          value={totalAmount}
          onChangeText={setTotalAmount}
          keyboardType="decimal-pad"
        />

        <Input
          label="Current Balance Owed"
          placeholder="150000"
          value={currentBalance}
          onChangeText={setCurrentBalance}
          onChangeText={(v) => {
            setCurrentBalance(v);
            if (errors.currentBalance) setErrors((prev) => ({ ...prev, currentBalance: undefined }));
          }}
          error={errors.currentBalance}
          keyboardType="decimal-pad"
        />

        <Input
          label="Interest Rate APR (%)"
          placeholder="12.5"
          value={interestRate}
          onChangeText={setInterestRate}
          keyboardType="decimal-pad"
        />

        <Input
          label="Minimum Monthly Payment"
          placeholder="5000"
          value={minimumPayment}
          onChangeText={setMinimumPayment}
          keyboardType="decimal-pad"
        />

        <DatePicker
          label="Next Payment Date (optional)"
          value={nextPaymentDate ? nextPaymentDate.split('T')[0] : ""}
          onChange={setNextPaymentDate}
          allowClear
        />

        {isEdit && (
          <>
            <Text style={styles.label}>Status</Text>
            <View style={styles.chipRow}>
              {DEBT_STATUSES.map((s) => (
                <TouchableOpacity
                  key={s.value}
                  style={[styles.chip, status === s.value && styles.chipActive]}
                  onPress={() => setStatus(s.value)}
                >
                  <Text style={[styles.chipText, status === s.value && styles.chipTextActive]}>
                    {s.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}

        <DatePicker
          label="Loan Start Date (optional)"
          value={startDate ? startDate.split('T')[0] : ""}
          onChange={setStartDate}
          allowClear
        />

        <Input
          label="Tenure (months, optional)"
          placeholder="e.g. 24"
          value={tenureMonths}
          onChangeText={setTenureMonths}
          keyboardType="number-pad"
        />

        <Input
          label="Notes / Terms (optional)"
          placeholder="Add terms, account numbers, or notes..."
          value={notes}
          onChangeText={setNotes}
          multiline
          numberOfLines={2}
        />

        {!isEdit && (
          <>
            <Text style={styles.label}>Deposit Loan Amount To Account (optional)</Text>
            <View style={styles.chipRow}>
              <TouchableOpacity
                style={[styles.chip, !accountId && styles.chipActive]}
                onPress={() => setAccountId("")}
              >
                <Text style={[styles.chipText, !accountId && styles.chipTextActive]}>
                  DO NOT CREDIT
                </Text>
              </TouchableOpacity>
              {accounts.map((acc: any) => (
                <TouchableOpacity
                  key={acc.id}
                  style={[styles.chip, accountId === acc.id && styles.chipActive]}
                  onPress={() => setAccountId(acc.id)}
                >
                  <Text style={[styles.chipText, accountId === acc.id && styles.chipTextActive]}>
                    {(acc.name || '').toUpperCase()}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}

        <View style={styles.buttonStack}>
          <Button
            title={isEdit ? "UPDATE DEBT" : "ADD DEBT"}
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
              <Text style={styles.deleteBtnText}>DELETE DEBT</Text>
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
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 16 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 2, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { ...typography.monoPrimary.label, fontSize: 11, color: colors.textMuted },
  chipTextActive: { color: "#FFFFFF" },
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