import { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  Modal,
} from 'react-native';
import { useRouter } from 'expo-router';
import { X, ArrowDown, Wallet, ChevronDown, Check, AlertTriangle } from 'lucide-react-native';
import { useAccounts } from '../../src/api/hooks/useAccounts';
import { useCreateTransaction } from '../../src/api/hooks/useTransactions';
import type { Schemas } from '../../src/api/client';
import { Card } from '../../src/components/ui/Card';
import { AmountInput } from '../../src/components/ui/AmountInput';
import { MoneyText } from '../../src/components/ui/MoneyText';
import { Button } from '../../src/components/ui/Button';
import { Input } from '../../src/components/ui/Input';
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { Skeleton } from '../../src/components/ui/Skeleton';
import { DatePicker } from '../../src/components/ui/DatePicker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../src/theme/useTheme';
import { typography } from '../../src/theme/typography';
import { useCurrency } from '../../src/hooks/useCurrency';
import { getErrorMessage } from '../../src/utils/errorMessage';
import { validateAmountText, parseValidatedAmount } from '../../src/utils/moneyValidation';
import { safeAdd, safeSub } from '../../src/utils/currency';
import { generateUuid } from '../../src/utils/uuid';
import { useToastStore } from '../../src/store/toastStore';
import { localDateYmd } from '../../src/sync/time';

export default function AccountTransferModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { format } = useCurrency();
  const { data: accountsData, isLoading: isLoadingAccounts } = useAccounts();
  const createTxMutation = useCreateTransaction();

  const accounts = Array.isArray(accountsData?.accounts) ? accountsData.accounts : [];

  const [fromAccountId, setFromAccountId] = useState<string>('');
  const [toAccountId, setToAccountId] = useState<string>('');
  const [amount, setAmount] = useState<string>('');
  const [feeAmount, setFeeAmount] = useState<string>('');
  const [transferDate, setTransferDate] = useState<string>(localDateYmd());
  const [description, setDescription] = useState<string>('');

  const [activePickerModal, setActivePickerModal] = useState<'from' | 'to' | null>(null);

  useEffect(() => {
    if (accounts.length > 0) {
      if (!fromAccountId) setFromAccountId(accounts[0].id || '');
      if (!toAccountId && accounts.length > 1) setToAccountId(accounts[1].id || '');
    }
  }, [accounts, fromAccountId, toAccountId]);

  const fromAccount = accounts.find((a) => a.id === fromAccountId);
  const toAccount = accounts.find((a) => a.id === toAccountId);

  const fromBalanceNum = Number(fromAccount?.balance || 0);
  const toBalanceNum = Number(toAccount?.balance || 0);
  const transferVal = parseValidatedAmount(amount);
  const feeVal = parseValidatedAmount(feeAmount);

  const totalDeduction = safeAdd(transferVal, feeVal);
  const fromNewBalance = safeSub(fromBalanceNum, totalDeduction);
  const toNewBalance = safeAdd(toBalanceNum, transferVal);

  const isValidAmount = transferVal > 0;
  const isInsufficient = fromAccount && totalDeduction > fromBalanceNum;

  const handleExecuteTransfer = () => {
    if (createTxMutation.isPending) return;
    const showValidationError = (message: string) =>
      useToastStore.getState().showToast({ type: 'warning', title: 'Validation Error', message });

    if (!fromAccountId || !toAccountId) {
      return showValidationError('Please select both source and destination accounts.');
    }
    if (fromAccountId === toAccountId) {
      return showValidationError('Source and destination accounts must be distinct.');
    }
    const amountErr = validateAmountText(amount, { label: 'Transfer amount' });
    if (amountErr || !isValidAmount) {
      return showValidationError(amountErr ?? 'Please enter a valid transfer amount.');
    }

    const fromName = fromAccount?.name || 'Source Account';
    const toName = toAccount?.name || 'Destination Account';
    const formattedAmountStr = format(transferVal, fromAccount?.currency);
    const idempotencyKey = generateUuid();

    useToastStore.getState().showConfirm({
      title: 'Confirm Transfer',
      message: `Are you sure you want to transfer ${formattedAmountStr} from "${fromName}" to "${toName}"?`,
      confirmText: 'Confirm Transfer',
      isDestructive: false,
      onConfirm: () => {
        if (createTxMutation.isPending) return;
        createTxMutation.mutate(
          {
            payload: {
              type: 'transfer',
              account_id: fromAccountId,
              to_account_id: toAccountId,
              amount: transferVal,
              fee_amount: feeVal > 0 ? feeVal : undefined,
              transaction_date: transferDate,
              description: description.trim() || `Transfer to ${toName}`,
            } as Schemas['StoreTransactionRequest'],
            idempotencyKey,
          },
          {
            onSuccess: () => {
              useToastStore.getState().showToast({
                type: 'success',
                title: 'Transfer Completed',
                message: `Successfully transferred ${formattedAmountStr} to ${toName}.`,
              });
              router.back();
            },
            onError: (e: unknown) => {
              useToastStore.getState().showToast({
                type: 'error',
                title: 'Transfer Failed',
                message: getErrorMessage(e, 'Failed to complete account transfer.'),
              });
            },
          }
        );
      },
    });
  };

  return (
    <ModalSheet style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}
        style={{ flex: 1 }}
      >
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: colors.borderSubtle }]}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>Inter-Account Transfer</Text>
            <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Move Funds</Text>
          </View>
          <TouchableOpacity
            onPress={() => router.back()}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityLabel="Close transfer modal"
          >
            <X size={22} color={colors.textMuted} />
          </TouchableOpacity>
        </View>

        {isLoadingAccounts ? (
          <View style={styles.content}>
            <Skeleton.Card height={80} style={{ marginBottom: 12 }} />
            <Skeleton.Card height={80} style={{ marginBottom: 12 }} />
            <Skeleton height={48} borderRadius={8} />
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={[
              styles.content,
              { paddingBottom: Math.max(insets.bottom + 20, 32) },
            ]}
            keyboardShouldPersistTaps="handled"
          >
            {/* Account Pickers Section */}
            <Card style={styles.sectionCard}>
              <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
                Accounts
              </Text>

              {/* Source Account */}
              <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>
                From (Source Account)
              </Text>
              <TouchableOpacity
                style={[
                  styles.dropdownTrigger,
                  { backgroundColor: colors.surfaceElevated, borderColor: colors.borderSubtle },
                ]}
                onPress={() => setActivePickerModal('from')}
                activeOpacity={0.8}
              >
                <View style={styles.dropdownLeft}>
                  <View style={[styles.dropdownIconBox, { backgroundColor: colors.incomeMuted }]}>
                    <Wallet size={16} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.dropdownAccountName, { color: colors.textPrimary }]} numberOfLines={1}>
                      {fromAccount?.name || 'Select Source Account'}
                    </Text>
                    <Text style={[styles.dropdownSubtext, { color: colors.textSecondary }]}>
                      {fromAccount
                        ? `${fromAccount.provider || (fromAccount.type ? fromAccount.type.toUpperCase() : 'ACCOUNT')} • Balance: ${format(fromBalanceNum, fromAccount.currency)}`
                        : 'Tap to select'}
                    </Text>
                  </View>
                </View>
                <ChevronDown size={18} color={colors.primary} />
              </TouchableOpacity>

              <View style={styles.directionDivider}>
                <ArrowDown size={16} color={colors.primary} />
              </View>

              {/* Destination Account */}
              <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>
                To (Destination Account)
              </Text>
              <TouchableOpacity
                style={[
                  styles.dropdownTrigger,
                  { backgroundColor: colors.surfaceElevated, borderColor: colors.borderSubtle },
                ]}
                onPress={() => setActivePickerModal('to')}
                activeOpacity={0.8}
              >
                <View style={styles.dropdownLeft}>
                  <View style={[styles.dropdownIconBox, { backgroundColor: colors.transferMuted }]}>
                    <Wallet size={16} color={colors.secondary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.dropdownAccountName, { color: colors.textPrimary }]} numberOfLines={1}>
                      {toAccount?.name || 'Select Destination Account'}
                    </Text>
                    <Text style={[styles.dropdownSubtext, { color: colors.textSecondary }]}>
                      {toAccount
                        ? `${toAccount.provider || (toAccount.type ? toAccount.type.toUpperCase() : 'ACCOUNT')} • Balance: ${format(toBalanceNum, toAccount.currency)}`
                        : 'Tap to select'}
                    </Text>
                  </View>
                </View>
                <ChevronDown size={18} color={colors.secondary} />
              </TouchableOpacity>
            </Card>

            {/* Transfer Details */}
            <Card style={styles.sectionCard}>
              <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
                Transfer Details
              </Text>

              <AmountInput
                label="Transfer Amount"
                value={amount}
                onChangeAmount={setAmount}
                currency={fromAccount?.currency || 'BDT'}
              />

              <AmountInput
                label="Transfer Fee (Optional)"
                value={feeAmount}
                onChangeAmount={setFeeAmount}
                currency={fromAccount?.currency || 'BDT'}
              />

              <DatePicker
                label="Transfer Date"
                value={transferDate}
                onChange={setTransferDate}
              />

              <Input
                label="Note / Reference (Optional)"
                placeholder="e.g. Savings allocation, Vault transfer"
                value={description}
                onChangeText={setDescription}
              />
            </Card>

            {/* Live Projected Balances Preview */}
            {fromAccount && toAccount && isValidAmount && (
              <Card style={styles.previewCard}>
                <Text style={[styles.sectionTitle, { color: colors.textSecondary, marginBottom: 8 }]}>
                  Projected Balances
                </Text>

                <View style={styles.previewRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.previewLabel, { color: colors.textMuted }]}>
                      {fromAccount.name} (After)
                    </Text>
                    <MoneyText
                      value={fromNewBalance}
                      currency={fromAccount.currency}
                      variant="md"
                      tone={fromNewBalance < 0 ? 'expense' : 'neutral'}
                    />
                  </View>
                  <View style={styles.previewArrowBox}>
                    <Text style={[styles.previewDiffText, { color: colors.expense }]}>
                      -{format(transferVal, fromAccount.currency)}
                    </Text>
                  </View>
                </View>

                <View style={[styles.previewRowDivider, { backgroundColor: colors.borderSubtle }]} />

                <View style={styles.previewRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.previewLabel, { color: colors.textMuted }]}>
                      {toAccount.name} (After)
                    </Text>
                    <MoneyText
                      value={toNewBalance}
                      currency={toAccount.currency}
                      variant="md"
                      tone="income"
                    />
                  </View>
                  <View style={styles.previewArrowBox}>
                    <Text style={[styles.previewDiffText, { color: colors.income }]}>
                      +{format(transferVal, toAccount.currency)}
                    </Text>
                  </View>
                </View>

                {isInsufficient && (
                  <View style={[styles.warningBox, { backgroundColor: colors.expenseMuted, borderColor: colors.danger }]}>
                    <AlertTriangle size={13} color={colors.danger} />
                    <Text style={[styles.warningText, { color: colors.danger }]}>
                      Transfer amount exceeds current available balance in {fromAccount.name}.
                    </Text>
                  </View>
                )}
              </Card>
            )}

            <Button
              title="Confirm Transfer"
              onPress={handleExecuteTransfer}
              loading={createTxMutation.isPending}
              style={{ marginTop: 8 }}
            />
          </ScrollView>
        )}

        {/* Account Selector Modal */}
        <Modal
          transparent
          visible={activePickerModal !== null}
          animationType="fade"
          onRequestClose={() => setActivePickerModal(null)}
        >
          <Pressable style={styles.modalOverlay} onPress={() => setActivePickerModal(null)}>
            <Card style={styles.pickerModalCard}>
              <View style={styles.pickerModalHeader}>
                <Text style={[styles.pickerModalTitle, { color: colors.textPrimary }]}>
                  {activePickerModal === 'from' ? 'Select Source Account' : 'Select Destination Account'}
                </Text>
                <TouchableOpacity
                  onPress={() => setActivePickerModal(null)}
                  hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                  accessibilityRole="button"
                  accessibilityLabel="Close account picker"
                >
                  <X size={20} color={colors.textMuted} />
                </TouchableOpacity>
              </View>

              <ScrollView style={{ maxHeight: 320 }}>
                {accounts
                  .filter((acc) => activePickerModal === 'from' || acc.id !== fromAccountId)
                  .map((acc) => {
                    const isSelected = activePickerModal === 'from' ? acc.id === fromAccountId : acc.id === toAccountId;
                    return (
                      <TouchableOpacity
                        key={`picker-item-${acc.id}`}
                        style={[
                          styles.pickerItem,
                          isSelected && { backgroundColor: colors.surfaceElevated },
                        ]}
                        onPress={() => {
                          if (activePickerModal === 'from') {
                            setFromAccountId(acc.id!);
                            if (acc.id === toAccountId) {
                              const other = accounts.find((a) => a.id !== acc.id);
                              if (other) setToAccountId(other.id!);
                            }
                          } else {
                            setToAccountId(acc.id!);
                          }
                          setActivePickerModal(null);
                        }}
                      >
                        <View style={styles.pickerItemLeft}>
                          <View
                            style={[
                              styles.dropdownIconBox,
                              { backgroundColor: isSelected ? colors.incomeMuted : colors.surfaceElevated },
                            ]}
                          >
                            <Wallet size={16} color={isSelected ? colors.primary : colors.textMuted} />
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text
                              style={[
                                styles.pickerItemName,
                                { color: isSelected ? colors.primary : colors.textPrimary },
                              ]}
                            >
                              {acc.name}
                            </Text>
                            <Text style={[styles.pickerItemSubtext, { color: colors.textSecondary }]}>
                              {acc.provider || acc.type?.toUpperCase()} • Balance: {format(Number(acc.balance || 0), acc.currency)}
                            </Text>
                          </View>
                        </View>
                        {isSelected ? <Check size={18} color={colors.primary} /> : null}
                      </TouchableOpacity>
                    );
                  })}
              </ScrollView>
            </Card>
          </Pressable>
        </Modal>
      </KeyboardAvoidingView>
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerSubtitle: {
    ...typography.body.sm,
    fontSize: 12,
  },
  headerTitle: {
    ...typography.heading.lg,
    fontSize: 20,
    fontWeight: '700',
  },
  content: {
    padding: 16,
  },
  sectionCard: {
    padding: 14,
    marginBottom: 12,
  },
  sectionTitle: {
    ...typography.body.bold,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 10,
  },
  fieldLabel: {
    ...typography.body.sm,
    fontSize: 12,
    marginBottom: 6,
  },
  dropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 6,
    borderWidth: 1,
  },
  dropdownLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  dropdownIconBox: {
    width: 32,
    height: 32,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dropdownAccountName: {
    ...typography.body.bold,
    fontSize: 14,
    fontWeight: '600',
  },
  dropdownSubtext: {
    ...typography.body.sm,
    fontSize: 11,
    marginTop: 2,
  },
  directionDivider: {
    alignItems: 'center',
    marginVertical: 8,
  },
  previewCard: {
    padding: 14,
    marginBottom: 12,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  previewRowDivider: {
    height: 1,
    marginVertical: 8,
  },
  previewLabel: {
    ...typography.body.sm,
    fontSize: 11,
    marginBottom: 2,
  },
  previewArrowBox: {
    alignItems: 'flex-end',
  },
  previewDiffText: {
    ...typography.tabular.sm,
    fontSize: 12,
    fontWeight: '600',
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 4,
    padding: 8,
    marginTop: 10,
  },
  warningText: {
    ...typography.body.sm,
    fontSize: 11,
    flex: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  pickerModalCard: {
    width: '100%',
    maxWidth: 360,
    padding: 16,
  },
  pickerModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  pickerModalTitle: {
    ...typography.body.bold,
    fontSize: 14,
    fontWeight: '600',
  },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    borderRadius: 6,
    marginBottom: 4,
  },
  pickerItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  pickerItemName: {
    ...typography.body.bold,
    fontSize: 13,
    fontWeight: '600',
  },
  pickerItemSubtext: {
    ...typography.body.sm,
    fontSize: 11,
    marginTop: 1,
  },
});
