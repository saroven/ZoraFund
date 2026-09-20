import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  View, Text, StyleSheet,
  TouchableOpacity, Switch,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { useNetworkStore } from "../../src/store/networkStore";
import { OfflineEditNotice } from "../../src/components/common/OfflineEditNotice";
import { Trash2, Bell, ArrowDownLeft, ArrowUpRight, ArrowLeftRight, ChevronDown, ChevronUp, Wallet } from "lucide-react-native";
import { useCreateRecurring, useUpdateRecurring, useDeleteRecurring, useRecurring } from "../../src/api/hooks/useRecurring";
import { useAccounts } from "../../src/api/hooks/useAccounts";
import { useCategories } from "../../src/api/hooks/useTransactions";
import { Account, Category, type Schemas } from "../../src/api/client";
import type { TransactionKind } from "../../src/utils/transactionPayload";
import { getErrorMessage } from "../../src/utils/errorMessage";
import { validateAmountText, validateDateOrder, parseValidatedAmount } from "../../src/utils/moneyValidation";
import { formatCurrency } from "../../src/utils/currency";
import { Input } from "../../src/components/ui/Input";
import { AmountInput } from "../../src/components/ui/AmountInput";
import { DatePicker } from "../../src/components/ui/DatePicker";
import { Button } from "../../src/components/ui/Button";
import { FormModalShell } from "../../src/components/ui/FormModalShell";
import { TransactionPickerModal } from "../../src/components/transactions/TransactionPickerModal";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "../../src/theme/useTheme";
import { typography } from "../../src/theme/typography";
import { formatDate, todayYMD } from "../../src/utils/dates";
import { useToastStore } from "../../src/store/toastStore";

const FREQUENCIES = ["daily", "weekly", "biweekly", "monthly", "quarterly", "yearly"] as const;

const TYPE_TABS = [
  { key: "expense" as const, label: "Expense", Icon: ArrowUpRight },
  { key: "income" as const, label: "Income", Icon: ArrowDownLeft },
  { key: "transfer" as const, label: "Transfer", Icon: ArrowLeftRight },
];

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

  const { data: items = [], isLoading: recurringLoading } = useRecurring();
  const existing = items.find((r) => r.id === id);

  const { data: accountsData } = useAccounts();
  const { data: categories, isLoading: isCategoriesLoading } = useCategories();

  const accounts: Account[] = Array.isArray(accountsData?.accounts) ? accountsData.accounts : [];
  const categoriesList: Category[] = Array.isArray(categories) ? categories : [];

  const [name, setName] = useState(existing?.name ?? "");
  const [type, setType] = useState<string>(existing?.type ?? "expense");
  const [description, setDescription] = useState(existing?.description ?? "");
  const [amount, setAmount] = useState(String(existing?.amount ?? ""));
  const [frequency, setFrequency] = useState<string>(existing?.frequency ?? "monthly");
  const [nextDueDate, setNextDueDate] = useState(
    existing?.next_due_date ? existing.next_due_date.split('T')[0] : todayYMD()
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
  const [activePicker, setActivePicker] = useState<'account' | 'toAccount' | 'category' | null>(null);
  const [showMoreDetails, setShowMoreDetails] = useState(false);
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
    setNextDueDate(existing.next_due_date ? existing.next_due_date.split('T')[0] : todayYMD());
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

  const selectedAccountId = accountId || accounts[0]?.id || '';
  const selectedAccount = accounts.find((a) => a.id === selectedAccountId);
  const selectedToAccount = accounts.find((a) => a.id === toAccountId);
  const selectedCategory = filteredCategories.find((c) => c.id === categoryId) || filteredCategories[0];
  const currency = selectedAccount?.currency || accounts[0]?.currency || 'BDT';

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
    if (type === 'transfer' && toAccountId && toAccountId === selectedAccountId) {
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
      account_id: selectedAccountId || '',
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
    <>
      <FormModalShell
        title={isEdit ? "Edit Recurring Rule" : "New Recurring Rule"}
        subtitle="Automated schedule & subscription cadence"
        onClose={() => router.back()}
        isLoading={isEdit && recurringLoading && !existing}
        loadingText="Loading recurring rule..."
        insetsBottom={insets.bottom}
        footer={
          <>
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
                  { borderColor: `${colors.danger}40`, backgroundColor: `${colors.danger}15` },
                  (isPending || isOffline) && { opacity: 0.5 },
                ]}
                onPress={handleDelete}
                disabled={isPending || isOffline}
              >
                <Trash2 size={14} color={colors.danger} />
                <Text style={[styles.deleteBtnText, { color: colors.danger }]}>Delete Recurring Rule</Text>
              </TouchableOpacity>
            )}
          </>
        }
      >
        <Input
          label="Rule / Subcription Name"
          placeholder="e.g. Netflix, Apartment Rent, Salary"
          value={name}
          onChangeText={setName}
          autoFocus={!isEdit}
        />

        <View style={styles.typeSelector}>
          {TYPE_TABS.map(({ key, label, Icon }) => {
            const active = type === key;
            const tone = key === 'expense' ? colors.expense : key === 'income' ? colors.income : colors.transfer;
            return (
              <TouchableOpacity
                key={key}
                style={[
                  styles.typeButton,
                  {
                    backgroundColor: active ? `${tone}15` : colors.surface,
                    borderColor: active ? tone : colors.borderSubtle,
                  },
                ]}
                onPress={() => setType(key)}
                activeOpacity={0.8}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                accessibilityLabel={label}
              >
                <Icon size={14} color={active ? tone : colors.textMuted} />
                <Text style={[styles.typeText, { color: active ? tone : colors.textMuted }]}>{label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={[styles.amountCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
          <AmountInput
            label={`Amount (${currency})`}
            currency={currency}
            value={amount}
            onChangeAmount={setAmount}
            placeholder="0.00"
          />
        </View>

        <View style={styles.sectionLabelRow}>
          <Text style={[styles.sectionLabel, { color: colors.textSecondary, marginBottom: 0 }]}>
            {type === 'transfer' ? 'From Account' : 'Account'}
          </Text>
          <TouchableOpacity
            onPress={() => router.push('/modal/account-quick-add')}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel="Quick add account"
          >
            <Text style={[styles.quickAddToggle, { color: colors.primary }]}>+ New</Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity
          style={[styles.accountRow, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}
          onPress={() => setActivePicker('account')}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Select account"
        >
          <View style={[styles.accountIconBox, { backgroundColor: `${colors.primary}15`, borderColor: `${colors.primary}30` }]}>
            <Wallet size={16} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.accountName, { color: colors.textPrimary }]} numberOfLines={1}>
              {selectedAccount?.name || 'Select Account'}
            </Text>
            <Text style={[styles.accountSubtext, { color: colors.textMuted }]} numberOfLines={1}>
              {selectedAccount ? accountSubtext(selectedAccount) : 'Tap to select account'}
            </Text>
          </View>
          <ChevronDown size={16} color={colors.textMuted} />
        </TouchableOpacity>

        {type === 'transfer' && (
          <>
            <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>To Account (Destination)</Text>
            <TouchableOpacity
              style={[styles.accountRow, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}
              onPress={() => setActivePicker('toAccount')}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Select destination account"
            >
              <View style={[styles.accountIconBox, { backgroundColor: `${colors.transfer}15`, borderColor: `${colors.transfer}30` }]}>
                <Wallet size={16} color={colors.transfer} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.accountName, { color: colors.textPrimary }]} numberOfLines={1}>
                  {selectedToAccount?.name || 'Select Destination Account'}
                </Text>
                <Text style={[styles.accountSubtext, { color: colors.textMuted }]} numberOfLines={1}>
                  {selectedToAccount ? accountSubtext(selectedToAccount) : 'Tap to select destination'}
                </Text>
              </View>
              <ChevronDown size={16} color={colors.textMuted} />
            </TouchableOpacity>
          </>
        )}

        {type !== 'transfer' && (
          <>
            <View style={styles.sectionLabelRow}>
              <Text style={[styles.sectionLabel, { color: colors.textSecondary, marginBottom: 0 }]}>Category</Text>
              <TouchableOpacity
                onPress={() => router.push({ pathname: '/modal/category-quick-add', params: { type } })}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityRole="button"
                accessibilityLabel="Quick add category"
              >
                <Text style={[styles.quickAddToggle, { color: colors.primary }]}>+ New</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              style={[styles.accountRow, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}
              onPress={() => setActivePicker('category')}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Select category"
            >
              <View style={[styles.accountIconBox, { backgroundColor: `${colors.primary}15`, borderColor: `${colors.primary}30` }]}>
                <Wallet size={16} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.accountName, { color: colors.textPrimary }]} numberOfLines={1}>
                  {selectedCategory?.name || (isCategoriesLoading ? 'Loading categories...' : 'Select Category')}
                </Text>
                <Text style={[styles.accountSubtext, { color: colors.textMuted }]} numberOfLines={1}>
                  {type === 'expense' ? 'Expense' : 'Income'} • Tap to change
                </Text>
              </View>
              <ChevronDown size={16} color={colors.textMuted} />
            </TouchableOpacity>
          </>
        )}

        <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>Frequency</Text>
        <View style={styles.chipRow}>
          {FREQUENCIES.map((f) => {
            const label = f.charAt(0).toUpperCase() + f.slice(1);
            const active = frequency === f;
            return (
              <TouchableOpacity
                key={f}
                style={[
                  styles.chip,
                  { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
                  active && { backgroundColor: `${colors.primary}15`, borderColor: colors.primary },
                ]}
                onPress={() => setFrequency(f)}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: colors.textMuted },
                    active && { color: colors.primary, fontWeight: "600" },
                  ]}
                >
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <DatePicker
          label="Next Due Date"
          value={nextDueDate}
          onChange={setNextDueDate}
        />

        <TouchableOpacity
          style={[styles.moreDetailsToggle, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}
          onPress={() => setShowMoreDetails(!showMoreDetails)}
          activeOpacity={0.7}
        >
          {showMoreDetails ? <ChevronUp size={14} color={colors.primary} /> : <ChevronDown size={14} color={colors.primary} />}
          <Text style={[styles.moreDetailsText, { color: colors.primary }]}>
            {showMoreDetails ? 'Hide optional details' : '+ More details (end date, reminders, cycles)'}
          </Text>
        </TouchableOpacity>

        {showMoreDetails && (
          <View style={styles.moreDetailsContainer}>
            <Input
              label="Description / Note (optional)"
              placeholder="Add memo or payment details..."
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={2}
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
              <Text style={[styles.sectionLabel, { color: colors.textSecondary, marginBottom: 0 }]}>Notify Via</Text>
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
                      { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
                      active && { backgroundColor: `${colors.primary}15`, borderColor: colors.primary },
                    ]}
                    onPress={() => toggleChannel(ch.id)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: colors.textMuted },
                        active && { color: colors.primary, fontWeight: "600" },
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

            <View style={[styles.switchRow, { borderColor: colors.borderSubtle }]}>
              <View style={styles.switchInfo}>
                <Text style={[styles.switchTitle, { color: colors.textPrimary }]}>Auto-Record Transaction</Text>
                <Text style={[styles.switchSubtitle, { color: colors.textMuted }]}>
                  Automatically log entry when due date is reached
                </Text>
              </View>
              <Switch
                value={autoRecord}
                onValueChange={setAutoRecord}
                trackColor={{ false: colors.borderStrong, true: colors.primary }}
                thumbColor={colors.white}
              />
            </View>
          </View>
        )}

        <OfflineEditNotice message="Saving a recurring rule needs a connection. Your existing rules stay readable offline." />
      </FormModalShell>

      <TransactionPickerModal
        activePicker={activePicker}
        onClose={() => setActivePicker(null)}
        type={type as TransactionKind}
        filteredCategories={filteredCategories}
        totalCategoriesCount={categoriesList.length}
        isCategoriesLoading={isCategoriesLoading}
        selectedCategoryId={categoryId}
        onSelectCategory={setCategoryId}
        accounts={accounts}
        selectedAccountId={selectedAccountId}
        selectedToAccountId={toAccountId}
        onSelectAccount={(newId) => {
          setAccountId(newId);
          if (newId === toAccountId) {
            const other = accounts.find((a) => a.id !== newId);
            setToAccountId(other?.id || '');
          }
        }}
        onSelectToAccount={setToAccountId}
        accountSubtext={accountSubtext}
      />
    </>
  );
}

const styles = StyleSheet.create({
  sectionLabel: {
    ...typography.body.sm,
    fontSize: 12,
    marginBottom: 8,
    fontWeight: "500",
  },
  sectionLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  quickAddToggle: {
    ...typography.body.sm,
    fontWeight: '600',
  },
  typeSelector: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  typeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
  },
  typeText: {
    ...typography.body.sm,
    fontWeight: '600',
  },
  amountCard: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 14,
    marginBottom: 16,
  },
  accountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 16,
  },
  accountIconBox: {
    width: 34,
    height: 34,
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  accountName: {
    ...typography.heading.sm,
    fontSize: 14,
  },
  accountSubtext: {
    ...typography.body.xs,
    marginTop: 1,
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
  moreDetailsToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 4,
    marginBottom: 14,
  },
  moreDetailsText: {
    ...typography.body.sm,
    fontWeight: '600',
  },
  moreDetailsContainer: {
    marginTop: 4,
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
  deleteBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
  },
  deleteBtnText: {
    ...typography.body.sm,
    fontWeight: "600",
  },
});
