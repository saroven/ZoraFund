import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  View, Text, ScrollView, StyleSheet,
  TouchableOpacity, KeyboardAvoidingView, Platform, Switch,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { useNetworkStore } from "../../src/store/networkStore";
import { OfflineEditNotice } from "../../src/components/common/OfflineEditNotice";
import { X, Trash2, Bell } from "lucide-react-native";
import { useCreateRecurring, useUpdateRecurring, useDeleteRecurring, useRecurring } from "../../src/api/hooks/useRecurring";
import { useAccounts } from "../../src/api/hooks/useAccounts";
import { useCategories } from "../../src/api/hooks/useTransactions";
import { Account, Category, type Schemas } from "../../src/api/client";
import { getErrorMessage } from "../../src/utils/errorMessage";
import { validateAmountText, validateDateOrder, parseValidatedAmount } from "../../src/utils/moneyValidation";
import { formatCurrency } from "../../src/utils/currency";
import { Input } from "../../src/components/ui/Input";
import { Dropdown } from "../../src/components/ui/Dropdown";
import { DatePicker } from "../../src/components/ui/DatePicker";
import { Button } from "../../src/components/ui/Button";
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "../../src/theme/useTheme";
import { typography } from "../../src/theme/typography";
import { formatDate } from "../../src/utils/dates";
import { useToastStore } from "../../src/store/toastStore";

const FREQUENCIES = ["daily", "weekly", "biweekly", "monthly", "quarterly", "yearly"] as const;

// Delivery channels, mirroring notification-rules SEND VIA mapping.
const CHANNEL_OPTIONS = [
  { id: "database", label: "In-App" },
  { id: "mail", label: "Email" },
  { id: "fcm", label: "Push" },
] as const;
const DEFAULT_CHANNELS = ["database", "mail", "fcm"];

export default function RecurringFormModal() {
  const router = useRouter();
  const isOffline = useNetworkStore((state) => !state.isConnected);
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = id != null && id !== "";

  const { data: items = [] } = useRecurring();
  const existing = items.find((r) => r.id === id);

  const { data: accountsData } = useAccounts();
  const { data: categories } = useCategories();

  const accounts: Account[] = Array.isArray(accountsData?.accounts) ? accountsData.accounts : [];
  const categoriesList: Category[] = Array.isArray(categories) ? categories : [];

  const [name, setName] = useState(existing?.name ?? "");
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
  const [reminderDays, setReminderDays] = useState(String(existing?.reminder_days ?? "3"));
  const [billingDay, setBillingDay] = useState(String(existing?.billing_day ?? ""));
  const [totalCycles, setTotalCycles] = useState(String(existing?.total_cycles ?? ""));
  const [autoRecord, setAutoRecord] = useState(existing?.auto_record ?? false);
  const [accountId, setAccountId] = useState(existing?.account_id ?? existing?.account?.id ?? accounts[0]?.id ?? "");
  const [toAccountId, setToAccountId] = useState(existing?.to_account_id ?? "");
  const [categoryId, setCategoryId] = useState(existing?.category_id ?? existing?.category?.id ?? "");
  // NULL channels = inherit the global bill_due rule. Tapping a chip
  // materializes the current effective set into a per-bill override.
  const [useGlobalChannels, setUseGlobalChannels] = useState(
    existing?.channels == null
  );
  const [channels, setChannels] = useState<string[]>(
    Array.isArray(existing?.channels) ? existing.channels : [...DEFAULT_CHANNELS]
  );

  // `existing` resolves async from useRecurring() — the useState initializers
  // above run once (usually before it loads). Hydrate once per loaded rule so
  // edit mode shows real values; the id guard keeps later refetches from
  // clobbering in-progress user edits.
  const hydratedId = useRef<string | null>(null);
  useEffect(() => {
    if (!isEdit || !existing || hydratedId.current === existing.id) return;
    hydratedId.current = existing.id ?? null;
    setName(existing.name ?? "");
    setType(existing.type ?? "expense");
    setDescription(existing.description ?? "");
    setAmount(String(existing.amount ?? ""));
    setFrequency((existing.frequency === 'fortnightly' ? 'biweekly' : existing.frequency) ?? "monthly");
    setNextDueDate(existing.next_due_date ? existing.next_due_date.split('T')[0] : new Date().toISOString().split('T')[0]);
    setEndDate(existing.end_date ? existing.end_date.split('T')[0] : "");
    setReminderDays(String(existing?.reminder_days ?? "3"));
    setBillingDay(String(existing?.billing_day ?? ""));
    setTotalCycles(String(existing?.total_cycles ?? ""));
    setAutoRecord(existing?.auto_record ?? false);
    setAccountId(existing?.account_id ?? existing?.account?.id ?? "");
    setToAccountId(existing?.to_account_id ?? "");
    setCategoryId(existing?.category_id ?? existing?.category?.id ?? "");
    setUseGlobalChannels(existing?.channels == null);
    setChannels(
      Array.isArray(existing?.channels) ? [...existing.channels] : [...DEFAULT_CHANNELS]
    );
  }, [isEdit, existing]);

  const createMutation = useCreateRecurring();
  const updateMutation = useUpdateRecurring();
  const deleteMutation = useDeleteRecurring();
  const isPending = createMutation.isPending || updateMutation.isPending || deleteMutation.isPending;

  // Live "will notify on" preview under the Reminder Days input. Blank means
  // the backend default (3); invalid input hides the preview (submit validates).
  const notifyPreview = useMemo(() => {
    if (!nextDueDate) return null;
    const raw = reminderDays.trim() === "" ? "3" : reminderDays.trim();
    const n = Number(raw);
    if (!Number.isInteger(n) || n < 0 || n > 30) return null;
    const parts = nextDueDate.split("-").map(Number);
    if (parts.length !== 3 || parts.some((p) => !Number.isFinite(p))) return null;
    const notify = new Date(parts[0], parts[1] - 1, parts[2]);
    if (isNaN(notify.getTime())) return null;
    notify.setDate(notify.getDate() - n);
    const iso = `${notify.getFullYear()}-${String(notify.getMonth() + 1).padStart(2, "0")}-${String(notify.getDate()).padStart(2, "0")}`;
    return { label: formatDate(iso), days: n };
  }, [nextDueDate, reminderDays]);

  const toggleChannel = (id: string) => {
    const base = useGlobalChannels ? [...DEFAULT_CHANNELS] : channels;
    const next = base.includes(id) ? base.filter((c) => c !== id) : [...base, id];
    setChannels(next);
    setUseGlobalChannels(false);
  };

  const filteredCategories = categoriesList.filter((c) => c.type === type);

  const accountSubtext = (acc: Account) => {
    const provider =
      acc?.institution_name || acc?.provider || acc?.type?.toUpperCase() || 'ACCOUNT';
    const bal = Number(acc?.balance);
    return Number.isFinite(bal) && acc?.balance != null
      ? `${provider} • Balance: ${formatCurrency(bal, acc?.currency || 'BDT')}`
      : provider;
  };

  const accountOptions = accounts.map((acc) => ({
    id: acc.id || '',
    title: acc.name || 'Unnamed Account',
    subtitle: accountSubtext(acc),
  }));

  const categoryOptions = filteredCategories.map((cat) => ({
    id: cat.id || '',
    title: cat.name || 'Unnamed Category',
    subtitle: (cat.type || type).toUpperCase(),
  }));

  const showValidationError = (message: string) =>
    useToastStore.getState().showToast({ type: 'warning', title: 'Validation', message });

  const handleSubmit = () => {
    if (isPending) return;
    if (!name.trim()) return showValidationError("Rule name is required.");
    // Backend StoreRecurringTransactionRequest: amount min:0.01 — "0" must fail.
    const amountErr = validateAmountText(amount, { label: 'Amount' });
    if (amountErr) return showValidationError(amountErr);
    if (!nextDueDate) return showValidationError("Next due date is required.");
    if (type === 'transfer' && !toAccountId) {
      return showValidationError("Choose a destination account for transfers.");
    }
    if (type === 'transfer' && toAccountId && toAccountId === (accountId || accounts[0]?.id)) {
      return showValidationError("Destination account must differ from the source account.");
    }
    const endErr = validateDateOrder(nextDueDate, endDate.trim(), 'End date');
    if (endErr) return showValidationError(`${endErr} (must be on or after the next due date).`);

    // Mirror backend limits (Store/UpdateRecurringTransactionRequest) so users
    // get a clear message instead of a raw 422.
    if (reminderDays.trim() !== "") {
      const n = Number(reminderDays);
      if (!Number.isInteger(n) || n < 0 || n > 30) {
        return showValidationError("Reminder days must be a whole number between 0 and 30.");
      }
    }
    if (billingDay.trim() !== "") {
      const n = Number(billingDay);
      if (!Number.isInteger(n) || n < 1 || n > 31) {
        return showValidationError("Billing day must be a whole number between 1 and 31.");
      }
    }
    if (totalCycles.trim() !== "") {
      const n = Number(totalCycles);
      if (!Number.isInteger(n) || n < 1) {
        return showValidationError("Total cycles must be a whole number of 1 or more.");
      }
    }
    if (!useGlobalChannels && channels.length === 0) {
      return showValidationError("Pick at least one notify channel or follow the global rule.");
    }

    const selectedAccId = accountId || accounts[0]?.id;
    const selectedCatId = type !== 'transfer' ? (categoryId || filteredCategories[0]?.id) : undefined;

    const payload: Schemas['StoreRecurringRequest'] & {
      title?: string;
      description?: string;
      channels?: string[] | null;
      auto_record?: boolean;
    } = {
      name: name.trim(),
      title: name.trim(),
      description: description.trim() || undefined,
      type: type as Schemas['StoreRecurringRequest']['type'],
      amount: parseValidatedAmount(amount),
      frequency: (frequency === 'biweekly' ? 'fortnightly' : frequency) as Schemas['StoreRecurringRequest']['frequency'],
      billing_day: billingDay ? Number(billingDay) : undefined,
      next_due_date: nextDueDate,
      end_date: endDate.trim() || undefined,
      total_cycles: totalCycles ? Number(totalCycles) : undefined,
      reminder_days: reminderDays ? Number(reminderDays) : 3,
      // Explicit null clears a stored override (undefined keys are dropped
      // by JSON serialization and would leave the old value in place).
      channels: useGlobalChannels ? null : channels,
      auto_record: autoRecord,
      account_id: selectedAccId || '',
      to_account_id: type === 'transfer' ? (toAccountId || undefined) : undefined,
      category_id: selectedCatId || undefined,
    };

    if (isEdit && id) {
      updateMutation.mutate(
        { id, payload },
        {
          onSuccess: () => router.back(),
          onError: (e: unknown) =>
            useToastStore.getState().showToast({
              type: 'error',
              title: 'Error',
              message: getErrorMessage(e, "Failed to update recurring rule."),
            }),
        }
      );
    } else {
      createMutation.mutate(payload, {
        onSuccess: () => router.back(),
        onError: (e: unknown) =>
          useToastStore.getState().showToast({
            type: 'error',
            title: 'Error',
            message: getErrorMessage(e, "Failed to create recurring rule."),
          }),
      });
    }
  };

  const handleDelete = () => {
    if (!id || isPending) return;
    useToastStore.getState().showConfirm({
      title: "Delete Recurring Rule",
      message: "Are you sure you want to delete this recurring transaction schedule?",
      confirmText: "DELETE",
      isDestructive: true,
      onConfirm: () => {
        deleteMutation.mutate(id, {
          onSuccess: () => {
            useToastStore.getState().showToast({
              type: "success",
              title: "Rule Deleted",
              message: "Recurring schedule was removed.",
            });
            router.back();
          },
          onError: (e: unknown) =>
            useToastStore.getState().showToast({
              type: "error",
              title: "Delete Failed",
              message: getErrorMessage(e, "Failed to delete rule."),
            }),
        });
      },
    });
  };

  return (
    <ModalSheet style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 64 : 0}
      >
      <View style={[styles.header, { borderBottomColor: colors.borderSubtle }]}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]} numberOfLines={1}>
            {isEdit ? "Edit Recurring Rule" : "New Recurring Rule"}
          </Text>
          <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
            Automated schedule & subscription cadence
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => router.back()}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityRole="button"
          accessibilityLabel="Close modal"
        >
          <X size={20} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.form,
          { paddingBottom: Math.max(insets.bottom + 20, 32) },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <Input
          label="Rule / Subcription Name"
          placeholder="e.g. Netflix, Apartment Rent, Salary"
          value={name}
          onChangeText={setName}
          autoFocus={!isEdit}
        />

        <Text style={[styles.label, { color: colors.textSecondary }]}>Transaction Type</Text>
        <View style={styles.chipRow}>
          {[
            { id: "expense", label: "Expense" },
            { id: "income", label: "Income" },
            { id: "transfer", label: "Transfer" },
          ].map((t) => (
            <TouchableOpacity
              key={t.id}
              style={[
                styles.chip,
                { backgroundColor: colors.surface, borderColor: colors.border },
                type === t.id && { backgroundColor: colors.primary, borderColor: colors.primary },
              ]}
              onPress={() => setType(t.id)}
            >
              <Text
                style={[
                  styles.chipText,
                  { color: colors.textSecondary },
                  type === t.id && { color: colors.white, fontWeight: "600" },
                ]}
              >
                {t.label}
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

        <Text style={[styles.label, { color: colors.textSecondary }]}>Frequency</Text>
        <View style={styles.chipRow}>
          {FREQUENCIES.map((f) => {
            const label = f.charAt(0).toUpperCase() + f.slice(1);
            const active = frequency === f;
            return (
              <TouchableOpacity
                key={f}
                style={[
                  styles.chip,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                  active && { backgroundColor: colors.primary, borderColor: colors.primary },
                ]}
                onPress={() => setFrequency(f)}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: colors.textSecondary },
                    active && { color: colors.white, fontWeight: "600" },
                  ]}
                >
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Account Dropdown */}
        <Dropdown
          label={type === 'transfer' ? 'From Account' : 'Account'}
          placeholder="Select Account"
          modalTitle={type === 'transfer' ? 'Select Source Account' : 'Select Account'}
          options={accountOptions}
          value={accountId || accounts[0]?.id || ''}
          onSelect={(id) => {
            setAccountId(id);
            if (id === toAccountId) {
              const other = accounts.find((a) => a.id !== id);
              setToAccountId(other?.id || '');
            }
          }}
          emptyText="No accounts found. Create one first."
        />

        {/* Destination Account Dropdown for Transfer */}
        {type === 'transfer' && (
          <Dropdown
            label="To Account (Destination)"
            placeholder="Select Destination Account"
            modalTitle="Select Destination Account"
            options={accountOptions.filter((o) => o.id !== (accountId || accounts[0]?.id))}
            value={toAccountId}
            onSelect={setToAccountId}
            accentColor={colors.secondary || colors.primary}
            emptyText="No other accounts available."
          />
        )}

        {/* Category Dropdown (only for expense/income) */}
        {type !== 'transfer' && (
          <Dropdown
            label="Category"
            placeholder="Select Category"
            modalTitle="Select Category"
            options={categoryOptions}
            value={categoryId || filteredCategories[0]?.id || ''}
            onSelect={setCategoryId}
            emptyText="No categories found."
          />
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
        {notifyPreview && (
          <View
            style={[
              styles.notifyPreview,
              { backgroundColor: `${colors.primary}12`, borderColor: `${colors.primary}40` },
            ]}
          >
            <Bell size={13} color={colors.primary} />
            <Text style={[styles.notifyPreviewText, { color: colors.primary }]}>
              Notifies {notifyPreview.label}
              {notifyPreview.days === 0 ? " (on the due date)" : ` (${notifyPreview.days}d before due)`}
            </Text>
          </View>
        )}

        <View style={styles.channelHeaderRow}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Notify Via</Text>
          {!useGlobalChannels && (
            <TouchableOpacity
              onPress={() => setUseGlobalChannels(true)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text style={[styles.channelReset, { color: colors.primary }]}>Follow global rule</Text>
            </TouchableOpacity>
          )}
        </View>
        <View style={styles.chipRow}>
          {CHANNEL_OPTIONS.map((ch) => {
            const active = useGlobalChannels || channels.includes(ch.id);
            return (
              <TouchableOpacity
                key={ch.id}
                style={[
                  styles.chip,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                  active && { backgroundColor: colors.primary, borderColor: colors.primary },
                ]}
                onPress={() => toggleChannel(ch.id)}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: colors.textSecondary },
                    active && { color: colors.white, fontWeight: "600" },
                  ]}
                >
                  {ch.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <Text style={[styles.channelHint, { color: colors.textMuted }]}>
          {useGlobalChannels
            ? "Following the global bill reminder rule."
            : "Per-bill override — the global rule is ignored for this bill."}
        </Text>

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
        <View style={[styles.switchRow, { borderBottomColor: colors.borderSubtle }]}>
          <View style={styles.switchInfo}>
            <Text style={[styles.switchTitle, { color: colors.textPrimary }]}>Auto-Record Transaction</Text>
            <Text style={[styles.switchSubtitle, { color: colors.textMuted }]}>
              Automatically log entry when due date is reached
            </Text>
          </View>
          <Switch
            value={autoRecord}
            onValueChange={setAutoRecord}
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor={colors.white}
          />
        </View>

        <OfflineEditNotice message="Saving a recurring rule needs a connection. Your existing rules stay readable offline." />

        <View style={styles.buttonStack}>
          <Button
            title={isEdit ? "Save Changes" : "Create Recurring Rule"}
            onPress={handleSubmit}
            loading={isPending}
            disabled={isPending || isOffline}
          />

          {isEdit && (
            <TouchableOpacity
              style={[
                styles.deleteBtn,
                { borderColor: `${colors.danger}40`, backgroundColor: `${colors.danger}10` },
                (isPending || isOffline) && { opacity: 0.5 },
              ]}
              onPress={handleDelete}
              disabled={isPending || isOffline}
            >
              <Trash2 size={16} color={colors.danger} />
              <Text style={[styles.deleteBtnText, { color: colors.danger }]}>Delete Recurring Rule</Text>
            </TouchableOpacity>
          )}

          <Button title="Cancel" variant="outline" onPress={() => router.back()} />
        </View>
      </ScrollView>
      </KeyboardAvoidingView>
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  headerSubtitle: {
    ...typography.body.xs,
    fontSize: 12,
    marginTop: 2,
  },
  headerTitle: {
    ...typography.heading.md,
    fontSize: 18,
    fontWeight: "700",
  },
  form: { padding: 20, paddingBottom: 60 },
  label: {
    ...typography.body.xs,
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 8,
    marginTop: 4,
  },
  notifyPreview: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: -8,
    marginBottom: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderRadius: 8,
  },
  notifyPreviewText: {
    ...typography.body.xs,
    fontSize: 12,
  },
  channelHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  channelReset: {
    ...typography.body.xs,
    fontSize: 12,
    fontWeight: "600",
  },
  channelHint: {
    ...typography.body.xs,
    fontSize: 11,
    marginTop: -8,
    marginBottom: 16,
  },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 16 },
  pillRow: { flexDirection: "row", marginBottom: 16 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    marginRight: 4,
  },
  chipText: {
    ...typography.body.xs,
    fontSize: 12,
  },
  switchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    marginBottom: 16,
  },
  switchInfo: {
    flex: 1,
    paddingRight: 12,
  },
  switchTitle: {
    ...typography.body.sm,
    fontSize: 13,
    fontWeight: "600",
  },
  switchSubtitle: {
    ...typography.body.xs,
    fontSize: 11,
    marginTop: 2,
  },
  buttonStack: { marginTop: 20, gap: 10 },
  deleteBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
  },
  deleteBtnText: {
    ...typography.body.sm,
    fontSize: 13,
    fontWeight: "600",
  },
});