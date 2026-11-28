import { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Switch } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { useCreateLending, useUpdateLending, useLendings } from '../../src/api/hooks/useLendings';
import { useContacts } from '../../src/api/hooks/useContacts';
import { useAccounts } from '../../src/api/hooks/useAccounts';
import { getErrorMessage } from '../../src/utils/errorMessage';
import { validateAmountText, parseValidatedAmount } from '../../src/utils/moneyValidation';
import { Input } from '../../src/components/ui/Input';
import { DatePicker } from '../../src/components/ui/DatePicker';
import { Button } from '../../src/components/ui/Button';
import { FormModalShell } from '../../src/components/ui/FormModalShell';
import { useTheme } from '../../src/theme/useTheme';
import { useTranslation } from '../../src/store/languageStore';
import { useToastStore } from '../../src/store/toastStore';

export default function LendingFormModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { t } = useTranslation();
  const { id, contact_id: paramContactId } = useLocalSearchParams<{ id?: string; contact_id?: string }>();
  const isEdit = Boolean(id);
  const [showMore, setShowMore] = useState(isEdit);

  const { data: lendings = [], isLoading } = useLendings();
  const { data: contacts = [] } = useContacts();
  const { data: accountsData } = useAccounts();
  const accounts = Array.isArray(accountsData) ? accountsData : (accountsData?.accounts ?? []);
  const existing = lendings.find((l) => l.id === id);

  const [contactId, setContactId] = useState<string>(paramContactId ?? '');
  const [borrowerName, setBorrowerName] = useState('');
  const [borrowerContact, setBorrowerContact] = useState('');
  const [purpose, setPurpose] = useState('');
  const [amount, setAmount] = useState('');
  const [accountId, setAccountId] = useState<string>('');
  const hasInitializedAccount = useRef(false);
  const [lentOn, setLentOn] = useState(new Date().toISOString().split('T')[0]);
  const [dueDate, setDueDate] = useState('');
  const [includeInNetWorth, setIncludeInNetWorth] = useState(false);
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<{ borrowerName?: string; amount?: string }>({});

  useEffect(() => {
    if (paramContactId && !isEdit) {
      const found = contacts.find((c) => c.id === paramContactId);
      if (found) {
        setContactId(found.id);
        setBorrowerName(found.name);
        if (found.phone) setBorrowerContact(found.phone);
      }
    }
  }, [paramContactId, contacts, isEdit]);

  useEffect(() => {
    if (!isEdit && !hasInitializedAccount.current && accounts.length > 0) {
      hasInitializedAccount.current = true;
      setAccountId(accounts[0].id);
    }
  }, [accounts, isEdit]);

  useEffect(() => {
    if (existing) {
      setContactId(existing.contact_id ?? '');
      setBorrowerName(existing.borrower_name ?? '');
      setBorrowerContact(existing.borrower_contact ?? '');
      setPurpose(existing.purpose ?? '');
      setAmount(String(existing.principal_amount ?? ''));
      setLentOn(existing.lent_on ? existing.lent_on.split('T')[0] : new Date().toISOString().split('T')[0]);
      setDueDate(existing.due_date ? existing.due_date.split('T')[0] : '');
      setIncludeInNetWorth(Boolean(existing.include_in_net_worth));
      setNotes(existing.notes ?? '');
    }
  }, [existing]);

  const createLending = useCreateLending();
  const updateLending = useUpdateLending();

  const validate = () => {
    const next: typeof errors = {};
    if (!borrowerName.trim()) next.borrowerName = 'Person name is required.';
    if (!isEdit) {
      const amtErr = validateAmountText(amount, { label: 'Amount lent', min: 0.01 });
      if (amtErr) next.amount = amtErr;
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;

    if (isEdit && id) {
      updateLending.mutate(
        {
          id,
          payload: {
            contact_id: contactId || null,
            borrower_name: borrowerName.trim(),
            borrower_contact: borrowerContact.trim() || null,
            purpose: purpose.trim() || null,
            lent_on: lentOn,
            due_date: dueDate || null,
            include_in_net_worth: includeInNetWorth,
            notes: notes.trim() || null,
          },
        },
        {
          onSuccess: () => {
            useToastStore.getState().showToast({ type: 'success', title: 'Saved', message: 'Loan details updated.' });
            router.back();
          },
          onError: (e) => {
            useToastStore.getState().showToast({ type: 'error', title: 'Update Failed', message: getErrorMessage(e, 'Could not update loan.') });
          },
        }
      );
      return;
    }

    createLending.mutate(
      {
        contact_id: contactId || null,
        borrower_name: borrowerName.trim(),
        borrower_contact: borrowerContact.trim() || null,
        purpose: purpose.trim() || null,
        principal_amount: parseValidatedAmount(amount),
        account_id: accountId || null,
        lent_on: lentOn,
        due_date: dueDate || null,
        include_in_net_worth: includeInNetWorth,
        notes: notes.trim() || null,
      },
      {
        onSuccess: () => {
          useToastStore.getState().showToast({ type: 'success', title: 'Loan Saved', message: `Recorded loan to ${borrowerName.trim()}.` });
          router.back();
        },
        onError: (e) => {
          useToastStore.getState().showToast({ type: 'error', title: 'Failed', message: getErrorMessage(e, 'Could not save loan.') });
        },
      }
    );
  };

  return (
    <FormModalShell
      title={isEdit ? t('form.lending.editTitle') : t('form.lending.addTitle')}
      subtitle={t('form.lending.subtitle')}
      onClose={() => router.back()}
      isLoading={isEdit && isLoading && !existing}
      insetsBottom={insets.bottom}
    >
      {contacts.length > 0 && (
        <View style={{ marginBottom: 12 }}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>{t('form.lending.pickFromPeople')}</Text>
          <View style={styles.chipRow}>
            {contacts.slice(0, 8).map((c) => {
              const selected = contactId === c.id;
              return (
                <TouchableOpacity
                  key={c.id}
                  onPress={() => {
                    if (selected) {
                      setContactId('');
                    } else {
                      setContactId(c.id);
                      setBorrowerName(c.name);
                      if (c.phone) setBorrowerContact(c.phone);
                    }
                  }}
                  style={[
                    styles.chip,
                    {
                      borderColor: selected ? colors.primary : colors.borderSubtle,
                      backgroundColor: selected ? `${colors.primary}15` : colors.surface,
                    },
                  ]}
                >
                  <Text style={{ color: selected ? colors.primary : colors.textSecondary, fontSize: 12, fontWeight: '600' }}>
                    {c.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}

      <Input
        label={t('form.lending.whoBorrowed')}
        placeholder="e.g. Rahim, Cousin Karim"
        value={borrowerName}
        onChangeText={(v) => {
          setBorrowerName(v);
          const match = contacts.find((c) => c.id === contactId);
          if (match && match.name !== v) setContactId('');
          if (errors.borrowerName) setErrors((p) => ({ ...p, borrowerName: undefined }));
        }}
        error={errors.borrowerName}
      />

      <Input
        label="Phone or Contact (Optional)"
        placeholder="e.g. 017xxxxxxxx"
        value={borrowerContact}
        onChangeText={setBorrowerContact}
      />

      {!isEdit && (
        <>
          <Input
            label={t('form.lending.howMuchGiven')}
            placeholder="0.00"
            keyboardType="decimal-pad"
            value={amount}
            onChangeText={(v) => {
              setAmount(v);
              if (errors.amount) setErrors((p) => ({ ...p, amount: undefined }));
            }}
            error={errors.amount}
          />

          <Text style={[styles.label, { color: colors.textSecondary }]}>{t('form.lending.giveFromAccount')}</Text>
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
              <Text style={{ color: accountId === '' ? colors.primary : colors.textSecondary, fontSize: 12 }}>
                No account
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
                  <Text style={{ color: selected ? colors.primary : colors.textSecondary, fontSize: 12, fontWeight: '600' }}>
                    {acc.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </>
      )}

      <DatePicker label={t('form.lending.dateGiven')} value={lentOn} onChange={setLentOn} />

      <TouchableOpacity
        style={[styles.moreToggle, { borderColor: colors.borderSubtle, backgroundColor: colors.surface }]}
        onPress={() => setShowMore((prev) => !prev)}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityState={{ expanded: showMore }}
        accessibilityLabel="More options"
      >
        <Text style={[styles.moreToggleText, { color: colors.textSecondary }]}>
          {showMore ? t('form.lending.hideMoreOptions') : t('form.lending.moreOptions')}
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
            label="Phone or Contact (Optional)"
            placeholder="e.g. 017xxxxxxxx"
            value={borrowerContact}
            onChangeText={setBorrowerContact}
          />

          <DatePicker label="Expected Return Date (Optional)" value={dueDate} onChange={setDueDate} />

          <Input
            label="Reason (Optional)"
            placeholder="e.g. Medical, House rent, Emergency"
            value={purpose}
            onChangeText={setPurpose}
          />

          <View style={[styles.switchRow, { borderColor: colors.borderSubtle, backgroundColor: colors.surface }]}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={{ color: colors.textPrimary, fontSize: 13, fontWeight: '600' }}>Count in my total balance</Text>
              <Text style={{ color: colors.textMuted, fontSize: 11, marginTop: 2 }}>
                Turn this on only if you are sure you will get this money back.
              </Text>
            </View>
            <Switch
              value={includeInNetWorth}
              onValueChange={setIncludeInNetWorth}
              accessibilityLabel="Count in my total balance"
            />
          </View>

          <Input
            label="Notes (Optional)"
            placeholder="Any extra note..."
            value={notes}
            onChangeText={setNotes}
            multiline
          />
        </View>
      )}

      <Button
        title={isEdit ? t('form.lending.saveBtn') : t('form.lending.createBtn')}
        onPress={handleSubmit}
        loading={createLending.isPending || updateLending.isPending}
        style={{ marginTop: 14 }}
      />
    </FormModalShell>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 12, fontWeight: '600', marginBottom: 6, marginTop: 4 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  chip: { minHeight: 36, justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, borderWidth: 1 },
  moreToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 8,
  },
  moreToggleText: {
    fontSize: 12,
    fontWeight: '600',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    marginVertical: 8,
  },
});
