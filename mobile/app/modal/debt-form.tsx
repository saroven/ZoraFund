import React, { useState, useEffect } from "react";
import {
  View, Text, ScrollView, StyleSheet,
  TouchableOpacity, Alert, KeyboardAvoidingView, Platform, ActivityIndicator,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { X, Trash2 } from "lucide-react-native";
import { useCreateDebt, useUpdateDebt, useDeleteDebt, useDebts } from "../../src/api/hooks/useDebts";
import { useAccounts } from "../../src/api/hooks/useAccounts";
import type { Account, Schemas } from "../../src/api/client";
import { getErrorMessage } from "../../src/utils/errorMessage";
import { validateAmountText, validateIntText, parseValidatedAmount } from "../../src/utils/moneyValidation";
import { Input } from "../../src/components/ui/Input";
import { DatePicker } from "../../src/components/ui/DatePicker";
import { HeaderTag } from "../../src/components/ui/HeaderTag";
import { Button } from "../../src/components/ui/Button";
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { colors } from "../../src/theme/colors";
import { typography } from "../../src/theme/typography";
import { useToastStore } from "../../src/store/toastStore";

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

  const { data: debts = [], isLoading: debtsLoading } = useDebts();
  const existing = debts.find((d) => d.id === id);

  const [name, setName] = useState(existing?.name ?? "");
  const [type, setType] = useState<string>(existing?.type ?? "credit_card");
  const [lenderName, setLenderName] = useState(existing?.lender_name ?? "");
  const [totalAmount, setTotalAmount] = useState(String(existing?.total_amount ?? existing?.original_balance ?? ""));
  const [currentBalance, setCurrentBalance] = useState(String(existing?.current_balance ?? existing?.original_balance ?? existing?.balance ?? ""));
  const [interestRate, setInterestRate] = useState(String(existing?.interest_rate ?? ""));
  const [minimumPayment, setMinimumPayment] = useState(String(existing?.minimum_payment ?? ""));
  const [nextPaymentDate, setNextPaymentDate] = useState(
    (existing?.next_payment_date ?? "") as string
  );
  const [startDate, setStartDate] = useState((existing?.start_date ?? "") as string);
  const [tenureMonths, setTenureMonths] = useState(String(existing?.tenure_months ?? ""));
  const [status, setStatus] = useState<string>(existing?.status ?? "active");
  const [notes, setNotes] = useState(existing?.notes ?? "");
  const [accountId, setAccountId] = useState(
    (existing?.linked_account_id ?? existing?.account_id ?? "") as string
  );
  const [errors, setErrors] = useState<{
    name?: string;
    totalAmount?: string;
    currentBalance?: string;
    interestRate?: string;
    minimumPayment?: string;
    tenureMonths?: string;
  }>({});

  useEffect(() => {
    if (existing) {
      setName(existing.name ?? "");
      if (existing.type) setType(existing.type);
      if (existing.lender_name != null) setLenderName(existing.lender_name);
      if (existing.total_amount != null || existing.original_balance != null) {
        setTotalAmount(String(existing.total_amount ?? existing.original_balance ?? ""));
      }
      if (existing.current_balance != null || existing.original_balance != null) {
        setCurrentBalance(String(existing.current_balance ?? existing.original_balance ?? ""));
      }
      if (existing.interest_rate != null) setInterestRate(String(existing.interest_rate));
      if (existing.minimum_payment != null) setMinimumPayment(String(existing.minimum_payment));
      if (existing.next_payment_date) setNextPaymentDate(String(existing.next_payment_date));
      if (existing.start_date) setStartDate(String(existing.start_date));
      if (existing.tenure_months != null) setTenureMonths(String(existing.tenure_months));
      if (existing.status) setStatus(existing.status);
      if (existing.notes != null) setNotes(existing.notes);
      if (existing.linked_account_id || existing.account_id) {
        setAccountId(String(existing.linked_account_id ?? existing.account_id));
      }
    }
  }, [existing]);

  const { data: accountsData } = useAccounts();
  const accounts = accountsData?.accounts ?? [];

  const createMutation = useCreateDebt();
  const updateMutation = useUpdateDebt();
  const deleteMutation = useDeleteDebt();
  const isPending = createMutation.isPending || updateMutation.isPending || deleteMutation.isPending;

  const validate = () => {
    // Mirrors backend StoreDebtRequest: total min:0.01, current min:0,
    // rate 0-100, minimum min:0. Garbage must never become Number(NaN).
    const newErrors: {
      name?: string;
      totalAmount?: string;
      currentBalance?: string;
      interestRate?: string;
      minimumPayment?: string;
      tenureMonths?: string;
    } = {};
    if (!name.trim()) newErrors.name = "Name is required.";
    const totalErr = validateAmountText(totalAmount || currentBalance, { label: 'Total amount', min: 0.01 });
    if (totalErr) newErrors.totalAmount = totalErr;
    const currentErr = validateAmountText(currentBalance, { label: 'Current balance', min: 0 });
    if (currentErr) {
      newErrors.currentBalance = currentErr;
    } else if (!totalErr) {
      const totalNum = parseValidatedAmount(totalAmount || currentBalance);
      if (parseValidatedAmount(currentBalance) > totalNum) {
        newErrors.currentBalance = "Current balance cannot exceed the total amount.";
      }
    }
    const rateErr = validateAmountText(interestRate, { label: 'Interest rate', min: 0, max: 100, optional: true });
    if (rateErr) newErrors.interestRate = rateErr;
    const minimumErr = validateAmountText(minimumPayment, { label: 'Minimum payment', min: 0, optional: true });
    if (minimumErr) newErrors.minimumPayment = minimumErr;
    const tenureErr = validateIntText(tenureMonths, { label: 'Tenure', min: 1, optional: true });
    if (tenureErr) newErrors.tenureMonths = tenureErr;
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (isPending) return;
    if (!validate()) return;

    const basePayload: Schemas['StoreDebtRequest'] = {
      name: name.trim(),
      type: type as Schemas['StoreDebtRequest']['type'],
      lender_name: lenderName.trim() || undefined,
      total_amount: parseValidatedAmount(totalAmount || currentBalance),
      interest_rate: interestRate.trim() ? parseValidatedAmount(interestRate) : 0,
      minimum_payment: minimumPayment.trim() ? parseValidatedAmount(minimumPayment) : 0,
      next_payment_date: nextPaymentDate || undefined,
      start_date: startDate || undefined,
      tenure_months: tenureMonths.trim() ? Number(tenureMonths) : undefined,
      notes: notes.trim() || undefined,
    };

    if (isEdit && id) {
      // current_balance + account_id are create-only / ledger-owned: never send on update
      // (mirrors web Debts/Index.tsx editPayload stripping + UpdateDebtRequest rules).
      updateMutation.mutate(
        { id, payload: { ...basePayload, status } as Schemas['UpdateDebtRequest'] },
        {
          onSuccess: () => router.back(),
          onError: (e: unknown) => Alert.alert("Error", getErrorMessage(e, "Failed to update debt.")),
        }
      );
    } else {
      createMutation.mutate(
        {
          ...basePayload,
          current_balance: parseValidatedAmount(currentBalance),
          account_id: accountId || undefined,
        } as Schemas['StoreDebtRequest'],
        {
          onSuccess: () => router.back(),
          onError: (e: unknown) => Alert.alert("Error", getErrorMessage(e, "Failed to add debt.")),
        }
      );
    }
  };

  const handleDelete = () => {
    if (!id || isPending) return;
    useToastStore.getState().showConfirm({
      title: "Delete Debt",
      message: "Are you sure you want to delete this debt account?",
      confirmText: "DELETE",
      isDestructive: true,
      onConfirm: () => {
        deleteMutation.mutate(id, {
          onSuccess: () => {
            useToastStore.getState().showToast({
              type: "success",
              title: "Debt Deleted",
              message: "Debt record was deleted.",
            });
            router.back();
          },
          onError: (e: unknown) =>
            useToastStore.getState().showToast({
              type: "error",
              title: "Delete Failed",
              message: getErrorMessage(e, "Failed to delete debt."),
            }),
        });
      },
    });
  };

  return (
    <ModalSheet style={styles.container}>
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
          onChangeText={(v) => {
            setTotalAmount(v);
            if (errors.totalAmount) setErrors((prev) => ({ ...prev, totalAmount: undefined }));
          }}
          error={errors.totalAmount}
          keyboardType="decimal-pad"
        />

        <Input
          label="Current Balance Owed"
          placeholder="150000"
          value={currentBalance}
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
          onChangeText={(v) => {
            setInterestRate(v);
            if (errors.interestRate) setErrors((prev) => ({ ...prev, interestRate: undefined }));
          }}
          error={errors.interestRate}
          keyboardType="decimal-pad"
        />

        <Input
          label="Minimum Monthly Payment"
          placeholder="5000"
          value={minimumPayment}
          onChangeText={(v) => {
            setMinimumPayment(v);
            if (errors.minimumPayment) setErrors((prev) => ({ ...prev, minimumPayment: undefined }));
          }}
          error={errors.minimumPayment}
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
          onChangeText={(v) => {
            setTenureMonths(v);
            if (errors.tenureMonths) setErrors((prev) => ({ ...prev, tenureMonths: undefined }));
          }}
          error={errors.tenureMonths}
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
              {accounts.map((acc: Account) => (
                <TouchableOpacity
                  key={acc.id}
                  style={[styles.chip, accountId === acc.id && styles.chipActive]}
                  onPress={() => setAccountId(acc.id ?? '')}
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
              style={[styles.deleteBtn, isPending && { opacity: 0.5 }]}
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
  chipTextActive: { color: colors.white },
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