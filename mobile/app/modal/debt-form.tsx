import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Trash2, ChevronDown, ChevronUp } from 'lucide-react-native';
import { useCreateDebt, useUpdateDebt, useDeleteDebt, useDebts } from '../../src/api/hooks/useDebts';
import { useContacts } from '../../src/api/hooks/useContacts';
import { useAccounts } from '../../src/api/hooks/useAccounts';
import type { Schemas } from '../../src/api/client';
import { getErrorMessage } from '../../src/utils/errorMessage';
import { validateAmountText, validateIntText, parseValidatedAmount } from '../../src/utils/moneyValidation';
import { Input } from '../../src/components/ui/Input';
import { DatePicker } from '../../src/components/ui/DatePicker';
import { Button } from '../../src/components/ui/Button';
import { FormModalShell } from '../../src/components/ui/FormModalShell';
import { useTheme } from '../../src/theme/useTheme';
import { useTranslation } from '../../src/store/languageStore';
import { typography } from '../../src/theme/typography';
import { useToastStore } from '../../src/store/toastStore';

const DEBT_TYPES = [
  { label: 'Credit Card', value: 'credit_card' },
  { label: 'Personal Loan', value: 'personal_loan' },
  { label: 'Mortgage', value: 'mortgage' },
  { label: 'Auto Loan', value: 'car_loan' },
  { label: 'Student Loan', value: 'student_loan' },
  { label: 'Other', value: 'other' },
] as const;

const DEBT_STATUSES = [
  { label: 'Active', value: 'active' },
  { label: 'Paid Off', value: 'paid_off' },
  { label: 'Paused', value: 'paused' },
] as const;

export default function DebtFormModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { t } = useTranslation();
  const { id, contact_id: paramContactId } = useLocalSearchParams<{ id?: string; contact_id?: string }>();
  const isEdit = id != null && id !== '';
  const [showMore, setShowMore] = useState(isEdit);
  const [balanceTouched, setBalanceTouched] = useState(isEdit);

  const { data: debts = [], isLoading: debtsLoading } = useDebts();
  const { data: contacts = [] } = useContacts();
  const { data: accountsData } = useAccounts();
  const accounts = Array.isArray(accountsData) ? accountsData : (accountsData?.accounts ?? []);
  const [accountId, setAccountId] = useState<string>('');
  const existing = debts.find((d) => d.id === id);

  const [name, setName] = useState(existing?.name ?? '');
  const [type, setType] = useState<string>(existing?.type ?? (paramContactId ? 'personal_loan' : 'credit_card'));
  const [contactId, setContactId] = useState<string>(existing?.contact_id ?? paramContactId ?? '');
  const [lenderName, setLenderName] = useState(existing?.lender_name ?? '');
  const [totalAmount, setTotalAmount] = useState(String(existing?.total_amount ?? existing?.original_balance ?? ''));
  const [currentBalance, setCurrentBalance] = useState(String(existing?.current_balance ?? existing?.original_balance ?? existing?.balance ?? ''));
  const [interestRate, setInterestRate] = useState(String(existing?.interest_rate ?? ''));
  const [minimumPayment, setMinimumPayment] = useState(String(existing?.minimum_payment ?? ''));
  const [nextPaymentDate, setNextPaymentDate] = useState(
    (existing?.next_payment_date ?? '') as string
  );
  const [startDate, setStartDate] = useState((existing?.start_date ?? '') as string);
  const [tenureMonths, setTenureMonths] = useState(String(existing?.tenure_months ?? ''));
  const [status, setStatus] = useState<string>(existing?.status ?? 'active');
  const [notes, setNotes] = useState(existing?.notes ?? '');

  const [errors, setErrors] = useState<{
    name?: string;
    totalAmount?: string;
    currentBalance?: string;
    interestRate?: string;
    minimumPayment?: string;
    tenureMonths?: string;
    status?: string;
  }>({});

  useEffect(() => {
    if (existing) {
      setName(existing?.name ?? '');
      setType(existing?.type ?? 'credit_card');
      setContactId(existing?.contact_id ?? '');
      setLenderName(existing?.lender_name ?? '');
      if (existing?.total_amount != null) setTotalAmount(String(existing.total_amount));
      if (existing?.current_balance != null) setCurrentBalance(String(existing.current_balance));
      if (existing?.interest_rate != null) setInterestRate(String(existing.interest_rate));
      if (existing?.minimum_payment != null) setMinimumPayment(String(existing.minimum_payment));
      if (existing?.next_payment_date) setNextPaymentDate(existing.next_payment_date.split('T')[0]);
      if (existing?.start_date) setStartDate(existing.start_date.split('T')[0]);
      if (existing?.tenure_months != null) setTenureMonths(String(existing.tenure_months));
      if (existing?.status) setStatus(existing.status);
      if (existing?.notes) setNotes(existing.notes);
    }
  }, [existing]);

  useEffect(() => {
    if (!isEdit && paramContactId && contacts.length > 0 && !lenderName) {
      const matched = contacts.find((c) => c.id === paramContactId);
      if (matched) {
        setLenderName(matched.name);
        if (!name) setName(`Borrowed from ${matched.name}`);
      }
    }
  }, [isEdit, paramContactId, contacts, lenderName, name]);

  const createDebt = useCreateDebt();
  const updateDebt = useUpdateDebt();
  const deleteDebt = useDeleteDebt();

  const validate = (): boolean => {
    const nextErrors: typeof errors = {};
    if (!name.trim()) nextErrors.name = 'Debt / creditor name is required.';

    const totalErr = validateAmountText(totalAmount, {
      label: 'Original balance',
      min: 1,
    });
    if (totalErr) nextErrors.totalAmount = totalErr;

    const balanceErr = validateAmountText(currentBalance, {
      label: 'Current balance',
      min: 0,
    });
    if (balanceErr) nextErrors.currentBalance = balanceErr;

    if (!totalErr && !balanceErr) {
      const totalVal = parseValidatedAmount(totalAmount);
      const balanceVal = parseValidatedAmount(currentBalance);
      if (balanceVal > totalVal) {
        nextErrors.currentBalance = 'Current balance cannot exceed the original balance.';
      }
      if (isEdit && status === 'paid_off' && balanceVal > 0) {
        nextErrors.status = 'Record payments to settle the balance before marking this paid off.';
      }
    }

    if (interestRate.trim()) {
      const apr = Number(interestRate);
      if (isNaN(apr) || apr < 0 || apr > 100) {
        nextErrors.interestRate = 'Interest rate must be between 0 and 100%.';
      }
    }

    if (minimumPayment.trim()) {
      const minErr = validateAmountText(minimumPayment, {
        label: 'Minimum payment',
        min: 0,
        optional: true,
      });
      if (minErr) nextErrors.minimumPayment = minErr;
    }

    if (tenureMonths.trim()) {
      const tenureErr = validateIntText(tenureMonths, {
        label: 'Tenure months',
        min: 1,
        max: 600,
        optional: true,
      });
      if (tenureErr) nextErrors.tenureMonths = tenureErr;
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;

    const payload = {
      name: name.trim(),
      type: type as Schemas['StoreDebtRequest']['type'],
      contact_id: contactId || undefined,
      lender_name: lenderName.trim() || undefined,
      account_id: !isEdit && accountId ? accountId : undefined,
      total_amount: parseValidatedAmount(totalAmount) ?? 0,
      // Balance is ledger-owned on edit: omit so sync keeps the server value.
      current_balance: isEdit ? undefined : (parseValidatedAmount(currentBalance) ?? 0),
      interest_rate: interestRate.trim() ? Number(interestRate) : undefined,
      minimum_payment: minimumPayment.trim() ? parseValidatedAmount(minimumPayment) ?? undefined : undefined,
      next_payment_date: nextPaymentDate || undefined,
      start_date: startDate || undefined,
      tenure_months: tenureMonths.trim() ? parseInt(tenureMonths, 10) : undefined,
      status,
      notes: notes.trim() || undefined,
    };

    if (isEdit && id) {
      updateDebt.mutate(
        { id, payload },
        {
          onSuccess: () => {
            useToastStore.getState().showToast({
              type: 'success',
              title: 'Debt Updated',
              message: `"${name.trim()}" was updated successfully.`,
            });
            router.back();
          },
          onError: (e: unknown) =>
            useToastStore.getState().showToast({
              type: 'error',
              title: 'Update Failed',
              message: getErrorMessage(e, 'Failed to update debt record.'),
            }),
        }
      );
    } else {
      createDebt.mutate(payload, {
        onSuccess: () => {
          useToastStore.getState().showToast({
            type: 'success',
            title: 'Debt Recorded',
            message: `"${name.trim()}" was added to obligations.`,
          });
          router.back();
        },
        onError: (e: unknown) =>
          useToastStore.getState().showToast({
            type: 'error',
            title: 'Creation Failed',
            message: getErrorMessage(e, 'Failed to record debt obligation.'),
          }),
      });
    }
  };

  const handleDelete = () => {
    if (!id) return;
    useToastStore.getState().showConfirm({
      title: 'Delete Debt Record',
      message: `Remove "${existing?.name || 'this debt'}"? Associated balance calculations will be updated.`,
      confirmText: 'Delete Record',
      isDestructive: true,
      onConfirm: () => {
        deleteDebt.mutate(id, {
          onSuccess: () => {
            useToastStore.getState().showToast({
              type: 'success',
              title: 'Debt Deleted',
              message: 'Debt record has been removed.',
            });
            router.back();
          },
          onError: (e: unknown) =>
            useToastStore.getState().showToast({
              type: 'error',
              title: 'Delete Failed',
              message: getErrorMessage(e, 'Failed to delete debt record.'),
            }),
        });
      },
    });
  };

  const isPending = createDebt.isPending || updateDebt.isPending;

  return (
    <FormModalShell
      title={isEdit ? t('form.debt.editTitle') : t('form.debt.addTitle')}
      subtitle={t('form.debt.subtitle')}
      onClose={() => router.back()}
      isLoading={isEdit && debtsLoading && !existing}
      loadingText={t('common.loading')}
      insetsBottom={insets.bottom}
    >
      <Input
        label={t('form.debt.titleLabel')}
        placeholder="e.g. Borrowed from Rahim, City Bank Card"
        value={name}
        onChangeText={(v) => {
          setName(v);
          if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
        }}
        error={errors.name}
        autoFocus={!isEdit}
      />

      {contacts.length > 0 && (
        <View style={{ marginBottom: 8 }}>
          <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>{t('form.debt.whoBorrowedFrom')}</Text>
          <View style={styles.chipRow}>
            {contacts.slice(0, 8).map((c) => {
              const selected = contactId === c.id;
              return (
                <TouchableOpacity
                  key={c.id}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: selected ? `${colors.primary}15` : colors.surface,
                      borderColor: selected ? colors.primary : colors.borderSubtle,
                    },
                  ]}
                  onPress={() => {
                    if (selected) {
                      setContactId('');
                    } else {
                      setContactId(c.id);
                      setLenderName(c.name);
                      if (!name.trim()) setName(`Borrowed from ${c.name}`);
                    }
                  }}
                >
                  <Text style={[styles.chipText, { color: selected ? colors.primary : colors.textSecondary }]}>
                    {c.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}

      <Input
        label={t('form.debt.lenderLabel')}
        placeholder="e.g. City Bank, Rahim"
        value={lenderName}
        onChangeText={(v) => {
          setLenderName(v);
          const match = contacts.find((c) => c.id === contactId);
          if (match && match.name !== v) setContactId('');
        }}
      />

      <View style={{ marginTop: 8 }}>
        <Input
          label={t('form.debt.amountBorrowed')}
          placeholder="0.00"
          value={totalAmount}
          onChangeText={(v) => {
            setTotalAmount(v);
            if (!isEdit && !balanceTouched) {
              setCurrentBalance(v);
            }
            if (errors.totalAmount) setErrors((prev) => ({ ...prev, totalAmount: undefined }));
          }}
          error={errors.totalAmount}
          keyboardType="decimal-pad"
        />
      </View>

      {!isEdit && (
        <>
          <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
            {t('form.debt.receiveIntoAccount')}
          </Text>
          <View style={styles.chipRow}>
            <TouchableOpacity
              onPress={() => setAccountId('')}
              style={[
                styles.chip,
                {
                  borderColor: accountId === '' ? colors.primary : colors.borderSubtle,
                  backgroundColor: accountId === '' ? `${colors.primary}15` : colors.surface,
                },
              ]}
            >
              <Text style={[styles.chipText, { color: accountId === '' ? colors.primary : colors.textSecondary }]}>
                {t('form.lending.noAccount')}
              </Text>
            </TouchableOpacity>
            {accounts.map((acc) => {
              const selected = accountId === acc.id;
              return (
                <TouchableOpacity
                  key={acc.id}
                  onPress={() => setAccountId(acc.id)}
                  style={[
                    styles.chip,
                    {
                      borderColor: selected ? colors.primary : colors.borderSubtle,
                      backgroundColor: selected ? `${colors.primary}15` : colors.surface,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: selected ? colors.primary : colors.textSecondary },
                      selected && { fontWeight: '700' },
                    ]}
                  >
                    {acc.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </>
      )}

      <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Type</Text>
      <View style={styles.chipRow}>
        {DEBT_TYPES.map((t) => {
          const isSelected = type === t.value;
          return (
            <TouchableOpacity
              key={t.value}
              style={[
                styles.chip,
                {
                  backgroundColor: isSelected ? `${colors.primary}15` : colors.surface,
                  borderColor: isSelected ? colors.primary : colors.borderSubtle,
                },
              ]}
              onPress={() => setType(t.value)}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.chipText,
                  { color: isSelected ? colors.textPrimary : colors.textSecondary },
                  isSelected && { fontWeight: '700' },
                ]}
              >
                {t.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <TouchableOpacity
        style={[styles.moreToggle, { borderColor: colors.borderSubtle, backgroundColor: colors.surface }]}
        onPress={() => setShowMore((prev) => !prev)}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityState={{ expanded: showMore }}
        accessibilityLabel="More options"
      >
        <Text style={[styles.moreToggleText, { color: colors.textSecondary }]}>
          {showMore ? 'Hide Extra Options' : 'More Options (Interest, Due Date, Notes)'}
        </Text>
        {showMore ? (
          <ChevronUp size={16} color={colors.textMuted} />
        ) : (
          <ChevronDown size={16} color={colors.textMuted} />
        )}
      </TouchableOpacity>

      {showMore && (
        <View style={{ marginTop: 10 }}>
          <Input
            label="Still Left to Pay"
            placeholder="0.00"
            value={currentBalance}
            onChangeText={(v) => {
              setBalanceTouched(true);
              setCurrentBalance(v);
              if (errors.currentBalance) setErrors((prev) => ({ ...prev, currentBalance: undefined }));
            }}
            error={errors.currentBalance}
            keyboardType="decimal-pad"
          />

          <View style={{ marginTop: 10 }}>
            <Input
              label="Interest Rate (%)"
              placeholder="e.g. 10"
              value={interestRate}
              onChangeText={(v) => {
                setInterestRate(v);
                if (errors.interestRate) setErrors((prev) => ({ ...prev, interestRate: undefined }));
              }}
              error={errors.interestRate}
              keyboardType="decimal-pad"
            />
          </View>

          <View style={{ marginTop: 10 }}>
            <Input
              label="Monthly Payment"
              placeholder="e.g. 2500"
              value={minimumPayment}
              onChangeText={(v) => {
                setMinimumPayment(v);
                if (errors.minimumPayment) setErrors((prev) => ({ ...prev, minimumPayment: undefined }));
              }}
              error={errors.minimumPayment}
              keyboardType="decimal-pad"
            />
          </View>

          <View style={{ marginTop: 10 }}>
            <DatePicker
              label="Next Due Date"
              value={nextPaymentDate}
              onChange={setNextPaymentDate}
              allowClear
            />
          </View>

          {isEdit && (
            <>
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Status</Text>
              <View style={styles.chipRow}>
                {DEBT_STATUSES.map((s) => {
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
              {errors.status ? (
                <Text style={{ color: colors.danger, fontSize: 12, marginTop: 6 }}>{errors.status}</Text>
              ) : null}
            </>
          )}

          <View style={{ marginTop: 10 }}>
            <Input
              label="Notes (Optional)"
              placeholder="Any extra note..."
              value={notes}
              onChangeText={setNotes}
              multiline
              numberOfLines={2}
            />
          </View>
        </View>
      )}

      <View style={styles.buttonStack}>
        <Button
          title={isEdit ? 'Save Changes' : 'Save Borrowed'}
          onPress={handleSubmit}
          loading={isPending}
          disabled={isPending}
          variant="primary"
        />

        {isEdit && (
          <TouchableOpacity
            style={[
              styles.deleteBtn,
              { borderColor: `${colors.danger}30`, backgroundColor: `${colors.danger}0A` },
              isPending && { opacity: 0.5 },
            ]}
            onPress={handleDelete}
            disabled={isPending}
            activeOpacity={0.7}
          >
            <Trash2 size={15} color={colors.danger} />
            <Text style={[styles.deleteBtnText, { color: colors.danger }]}>
              {deleteDebt.isPending ? 'Removing...' : 'Delete Borrowed Record'}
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
    justifyContent: 'space-between',
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 12,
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