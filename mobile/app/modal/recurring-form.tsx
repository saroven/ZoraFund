import React, { useState } from "react";
import {
  View, Text, ScrollView, StyleSheet,
  TouchableOpacity, Alert, KeyboardAvoidingView, Platform, Switch,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { X, Trash2 } from "lucide-react-native";
import { useCreateRecurring, useUpdateRecurring, useDeleteRecurring, useRecurring } from "../../src/api/hooks/useRecurring";
import { useAccounts } from "../../src/api/hooks/useAccounts";
import { useCategories } from "../../src/api/hooks/useTransactions";
import { Account, Category, Recurring } from "../../src/api/client";
import { getErrorMessage } from "../../src/utils/errorMessage";
import { Input } from "../../src/components/ui/Input";
import { HeaderTag } from "../../src/components/ui/HeaderTag";
import { DatePicker } from "../../src/components/ui/DatePicker";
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

  const { data: accountsData } = useAccounts();
  const { data: categories } = useCategories();

  const accounts: Account[] = Array.isArray(accountsData?.accounts) ? accountsData.accounts : [];
  const categoriesList: Category[] = Array.isArray(categories) ? categories : [];

  const [name, setName] = useState(existing?.name ?? existing?.title ?? "");
  const [type, setType] = useState<string>(existing?.type ?? "expense");
  const [description, setDescription] = useState(existing?.description ?? "");
  const [amount, setAmount] = useState(String(existing?.amount ?? ""));
  const [frequency, setFrequency] = useState<string>(existing?.frequency ?? "monthly");
  const [nextDueDate, setNextDueDate] = useState(
    existing?.next_due_date ? existing.next_due_date.split('T')[0] : new Date().toISOString().split('T')[0]
  );
  const [endDate, setEndDate] = useState(
    existing?.end_date ? existing.end_date.split('T')[0] : ""
  );
  const [reminderDays, setReminderDays] = useState(String((existing as any)?.reminder_days ?? "3"));
  const [billingDay, setBillingDay] = useState(String((existing as any)?.billing_day ?? ""));
  const [totalCycles, setTotalCycles] = useState(String((existing as any)?.total_cycles ?? ""));
  const [autoRecord, setAutoRecord] = useState((existing as any)?.auto_record ?? false);
  const [accountId, setAccountId] = useState(existing?.account_id ?? accounts[0]?.id ?? "");
  const [toAccountId, setToAccountId] = useState(existing?.to_account_id ?? "");
  const [categoryId, setCategoryId] = useState(existing?.category_id ?? "");

  const createMutation = useCreateRecurring();
  const updateMutation = useUpdateRecurring();
  const deleteMutation = useDeleteRecurring();
  const isPending = createMutation.isPending || updateMutation.isPending || deleteMutation.isPending;

  const filteredCategories = categoriesList.filter((c) => c.type === type);

  const handleSubmit = () => {
    if (!name.trim()) return Alert.alert("Validation", "Rule name is required.");
    if (!amount || isNaN(Number(amount))) return Alert.alert("Validation", "Enter a valid amount.");
    if (!nextDueDate) return Alert.alert("Validation", "Next due date is required.");

    const selectedAccId = accountId || accounts[0]?.id;
    const selectedCatId = type !== 'transfer' ? (categoryId || filteredCategories[0]?.id) : undefined;

    const payload: any = {
      name: name.trim(),
      title: name.trim(),
      description: description.trim() || undefined,
      type,
      amount: Number(amount),
      frequency: frequency === 'biweekly' ? 'fortnightly' : frequency,
      billing_day: billingDay ? Number(billingDay) : undefined,
      next_due_date: nextDueDate,
      end_date: endDate.trim() || undefined,
      total_cycles: totalCycles ? Number(totalCycles) : undefined,
      reminder_days: reminderDays ? Number(reminderDays) : 3,
      auto_record: autoRecord,
      account_id: selectedAccId || undefined,
      to_account_id: type === 'transfer' ? (toAccountId || undefined) : undefined,
      category_id: selectedCatId || undefined,
    };

    if (isEdit && id) {
      updateMutation.mutate(
        { id, payload },
        {
          onSuccess: () => router.back(),
          onError: (e: any) => Alert.alert("Error", getErrorMessage(e, "Failed to update recurring rule.")),
        }
      );
    } else {
      createMutation.mutate(payload, {
        onSuccess: () => router.back(),
        onError: (e: any) => Alert.alert("Error", getErrorMessage(e, "Failed to create recurring rule.")),
      });
    }
  };

  const handleDelete = () => {
    if (!id) return;
    Alert.alert(
      "Delete Recurring Rule",
      "Are you sure you want to delete this recurring transaction schedule?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            deleteMutation.mutate(id, {
              onSuccess: () => router.back(),
              onError: (e: any) => Alert.alert("Error", getErrorMessage(e, "Failed to delete rule.")),
            });
          },
        },
      ]
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={styles.handle} />
      <View style={styles.header}>
        <View>
          <HeaderTag label={isEdit ? "EDIT COMMITMENT" : "RECURRING COMMITMENT"} />
          <Text style={styles.headerTitle}>{isEdit ? "Update Recurring Rule" : "Create Recurring Rule"}</Text>
        </View>
        <TouchableOpacity onPress={() => router.back()} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <X size={22} color={colors.textMuted} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
        <Input
          label="Rule / Subcription Name"
          placeholder="e.g. Netflix, Apartment Rent, Salary"
          value={name}
          onChangeText={setName}
          autoFocus={!isEdit}
        />

        <Text style={styles.label}>Transaction Type</Text>
        <View style={styles.chipRow}>
          {["expense", "income", "transfer"].map((t) => (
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
          label="Description / Note (optional)"
          placeholder="Add memo or payment details..."
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={2}
        />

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

        {/* Account Selector Pills */}
        <Text style={styles.label}>{type === 'transfer' ? 'From Account' : 'Account'}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pillRow}>
          {accounts.map((acc) => {
            const isSelected = (accountId || accounts[0]?.id) === acc.id;
            return (
              <TouchableOpacity
                key={acc.id}
                style={[styles.chip, isSelected && styles.chipActive]}
                onPress={() => setAccountId(acc.id || '')}
              >
                <Text style={[styles.chipText, isSelected && styles.chipTextActive]}>
                  {(acc.name || '').toUpperCase()}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Destination Account for Transfer */}
        {type === 'transfer' && (
          <>
            <Text style={styles.label}>To Account (Destination)</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pillRow}>
              {accounts
                .filter((acc) => acc.id !== (accountId || accounts[0]?.id))
                .map((acc) => {
                  const isSelected = toAccountId === acc.id;
                  return (
                    <TouchableOpacity
                      key={acc.id}
                      style={[styles.chip, isSelected && styles.chipActive]}
                      onPress={() => setToAccountId(acc.id || '')}
                    >
                      <Text style={[styles.chipText, isSelected && styles.chipTextActive]}>
                        {(acc.name || '').toUpperCase()}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
            </ScrollView>
          </>
        )}

        {/* Category Selector Pills (only for expense/income) */}
        {type !== 'transfer' && (
          <>
            <Text style={styles.label}>Category</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pillRow}>
              {filteredCategories.map((cat) => {
                const isSelected = (categoryId || filteredCategories[0]?.id) === cat.id;
                return (
                  <TouchableOpacity
                    key={cat.id}
                    style={[styles.chip, isSelected && styles.chipActive]}
                    onPress={() => setCategoryId(cat.id || '')}
                  >
                    <Text style={[styles.chipText, isSelected && styles.chipTextActive]}>
                      {(cat.name || '').toUpperCase()}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </>
        )}

        <DatePicker
          label="Next Due Date"
          value={nextDueDate}
          onChange={setNextDueDate}
          showPresets
        />

        <DatePicker
          label="End Date (optional)"
          value={endDate}
          onChange={setEndDate}
          allowClear
        />

        <Input
          label="Reminder Days in Advance"
          placeholder="3"
          value={reminderDays}
          onChangeText={setReminderDays}
          keyboardType="number-pad"
        />

        <Input
          label="Billing Day (1-31, optional)"
          placeholder="15"
          value={billingDay}
          onChangeText={setBillingDay}
          keyboardType="number-pad"
        />

        <Input
          label="Total Cycles (optional)"
          placeholder="Leave blank for ongoing"
          value={totalCycles}
          onChangeText={setTotalCycles}
          keyboardType="number-pad"
        />

        {/* Auto Record Switch */}
        <View style={styles.switchRow}>
          <View style={styles.switchInfo}>
            <Text style={styles.switchTitle}>Auto-Record Transaction</Text>
            <Text style={styles.switchSubtitle}>Automatically log entry when due date is reached</Text>
          </View>
          <Switch
            value={autoRecord}
            onValueChange={setAutoRecord}
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor="#FFFFFF"
          />
        </View>

        <View style={styles.buttonStack}>
          <Button
            title={isEdit ? "UPDATE RULE" : "CREATE RULE"}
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
              <Text style={styles.deleteBtnText}>DELETE RECURRING RULE</Text>
            </TouchableOpacity>
          )}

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
  headerTitle: { ...typography.heading.lg, color: colors.textPrimary },
  form: { padding: 20, paddingBottom: 60 },
  label: { ...typography.monoPrimary.label, fontSize: 11, color: colors.textSecondary, marginBottom: 8, marginTop: 4 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 16 },
  pillRow: { flexDirection: "row", marginBottom: 16 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 2, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, marginRight: 8 },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { ...typography.monoPrimary.label, fontSize: 11, color: colors.textMuted },
  chipTextActive: { color: "#FFFFFF" },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    marginBottom: 16,
  },
  switchInfo: {
    flex: 1,
    paddingRight: 12,
  },
  switchTitle: {
    ...typography.monoPrimary.label,
    fontSize: 12,
    color: colors.textPrimary,
  },
  switchSubtitle: {
    ...typography.body.sm,
    color: colors.textMuted,
    marginTop: 2,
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