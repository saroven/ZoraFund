import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Pressable,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { useRouter } from 'expo-router';
import { X, ArrowDown, Wallet, ChevronDown, Check, AlertTriangle } from 'lucide-react-native';
import { useAccounts } from '../../src/api/hooks/useAccounts';
import { useCreateTransaction } from '../../src/api/hooks/useTransactions';
import type { Schemas } from '../../src/api/client';
import { Card } from '../../src/components/ui/Card';
import { HeaderTag } from '../../src/components/ui/HeaderTag';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { DatePicker } from '../../src/components/ui/DatePicker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../src/theme/colors';
import { typography } from '../../src/theme/typography';
import { useCurrency } from '../../src/hooks/useCurrency';
import { getErrorMessage } from '../../src/utils/errorMessage';
import { validateAmountText, parseValidatedAmount } from '../../src/utils/moneyValidation';
import { generateUuid } from '../../src/utils/uuid';
import { useToastStore } from '../../src/store/toastStore';

export default function AccountTransferModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { format } = useCurrency();
  const { data: accountsData, isLoading: isLoadingAccounts } = useAccounts();
  const createTxMutation = useCreateTransaction();

  const accounts = Array.isArray(accountsData?.accounts) ? accountsData.accounts : [];

  const [fromAccountId, setFromAccountId] = useState<string>('');
  const [toAccountId, setToAccountId] = useState<string>('');
  const [amount, setAmount] = useState<string>('');
  const [transferDate, setTransferDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [description, setDescription] = useState<string>('');

  const [activePickerModal, setActivePickerModal] = useState<'from' | 'to' | null>(null);

  // Pre-select initial source and destination accounts
  useEffect(() => {
    if (accounts.length > 0) {
      if (!fromAccountId) setFromAccountId(accounts[0].id || '');
      if (!toAccountId && accounts.length > 1) setToAccountId(accounts[1].id || '');
    }
  }, [accounts]);

  const fromAccount = accounts.find((a) => a.id === fromAccountId);
  const toAccount = accounts.find((a) => a.id === toAccountId);

  const fromBalanceNum = Number(fromAccount?.balance || 0);
  const toBalanceNum = Number(toAccount?.balance || 0);
  const transferVal = Number(amount) || 0;

  const fromNewBalance = fromBalanceNum - transferVal;
  const toNewBalance = toBalanceNum + transferVal;

  const isValidAmount = transferVal > 0;
  const isInsufficient = fromAccount && transferVal > fromBalanceNum;

  const handleQuickPreset = (preset: number) => {
    const current = Number(amount) || 0;
    setAmount(String(current + preset));
  };

  const handleExecuteTransfer = () => {
    if (createTxMutation.isPending) return;
    if (!fromAccountId || !toAccountId) {
      return Alert.alert('Validation Error', 'Please select both source and destination accounts.');
    }
    if (fromAccountId === toAccountId) {
      return Alert.alert('Validation Error', 'Source and destination accounts must be distinct.');
    }
    const amountErr = validateAmountText(amount, { label: 'Transfer amount' });
    if (amountErr || !isValidAmount) {
      return Alert.alert('Validation Error', amountErr ?? 'Please enter a valid transfer amount.');
    }

    const fromName = fromAccount?.name || 'Source Account';
    const toName = toAccount?.name || 'Destination Account';
    const formattedAmountStr = format(transferVal, fromAccount?.currency);
    // Idempotency key minted once per confirmed intent: a retry of the same
    // confirmation (double-tap, timeout retry, offline replay) returns the
    // original transaction instead of creating a second one.
    const idempotencyKey = generateUuid();

    useToastStore.getState().showConfirm({
      title: 'Confirm Transfer',
      message: `Are you sure you want to transfer ${formattedAmountStr} from "${fromName}" to "${toName}"?`,
      confirmText: 'CONFIRM TRANSFER',
      isDestructive: false,
      onConfirm: () => {
        if (createTxMutation.isPending) return;
        createTxMutation.mutate(
          {
            payload: {
              type: 'transfer',
              account_id: fromAccountId,
              to_account_id: toAccountId,
              amount: parseValidatedAmount(amount),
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
    <ModalSheet style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}
        style={{ flex: 1 }}
      >

      {/* Header */}
      <View style={styles.header}>
        <View style={{ flex: 1, paddingRight: 12 }}>
          <HeaderTag label="INTER-ACCOUNT TRANSFER" />
          <Text style={styles.headerTitle}>Move Funds</Text>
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
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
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
            <Text style={styles.sectionTitle}>1. SELECT ACCOUNTS</Text>

            {/* FROM ACCOUNT SELECTOR DROPDOWN */}
            <Text style={styles.fieldLabel}>FROM ACCOUNT (SOURCE)</Text>
            <TouchableOpacity
              style={[styles.dropdownTrigger, styles.dropdownTriggerFrom]}
              onPress={() => setActivePickerModal('from')}
              activeOpacity={0.8}
            >
              <View style={styles.dropdownLeft}>
                <View style={[styles.dropdownIconBox, { backgroundColor: `${colors.primary}20` }]}>
                  <Wallet size={16} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.dropdownAccountName} numberOfLines={1}>
                    {fromAccount?.name || 'Select Source Account'}
                  </Text>
                  <Text style={styles.dropdownSubtext}>
                    {fromAccount
                      ? `${fromAccount.provider || (fromAccount.type ? fromAccount.type.toUpperCase() : 'ACCOUNT')} • Balance: ${format(fromBalanceNum, fromAccount.currency)}`
                      : 'Tap to select account'}
                  </Text>
                </View>
              </View>
              <ChevronDown size={18} color={colors.primary} />
            </TouchableOpacity>

            <View style={styles.directionDivider}>
              <ArrowDown size={16} color={colors.primary} />
            </View>

            {/* TO ACCOUNT SELECTOR DROPDOWN */}
            <Text style={styles.fieldLabel}>TO ACCOUNT (DESTINATION)</Text>
            <TouchableOpacity
              style={[styles.dropdownTrigger, styles.dropdownTriggerTo]}
              onPress={() => setActivePickerModal('to')}
              activeOpacity={0.8}
            >
              <View style={styles.dropdownLeft}>
                <View style={[styles.dropdownIconBox, { backgroundColor: `${colors.secondary}20` }]}>
                  <Wallet size={16} color={colors.secondary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.dropdownAccountName} numberOfLines={1}>
                    {toAccount?.name || 'Select Destination Account'}
                  </Text>
                  <Text style={styles.dropdownSubtext}>
                    {toAccount
                      ? `${toAccount.provider || (toAccount.type ? toAccount.type.toUpperCase() : 'ACCOUNT')} • Balance: ${format(toBalanceNum, toAccount.currency)}`
                      : 'Tap to select account'}
                  </Text>
                </View>
              </View>
              <ChevronDown size={18} color={colors.secondary} />
            </TouchableOpacity>
          </Card>

          {/* Amount & Date Section */}
          <Card style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>2. TRANSFER DETAILS</Text>

            <Input
              label="Transfer Amount"
              placeholder="0.00"
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
            />

            {/* Quick Amount Presets */}
            <View style={styles.presetRow}>
              {[500, 1000, 5000, 10000].map((preset) => (
                <TouchableOpacity
                  key={`preset-${preset}`}
                  style={styles.presetChip}
                  onPress={() => handleQuickPreset(preset)}
                >
                  <Text style={styles.presetChipText}>+{format(preset, fromAccount?.currency).replace('.00', '')}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <DatePicker
              label="Transfer Date"
              value={transferDate}
              onChange={setTransferDate}
            />

            <Input
              label="Description / Reference Note (Optional)"
              placeholder="e.g. ATM Withdrawal, Vault Deposit"
              value={description}
              onChangeText={setDescription}
            />
          </Card>

          {/* LIVE BALANCE IMPACT PREVIEW */}
          {fromAccount && toAccount && isValidAmount && (
            <Card style={styles.previewCard}>
              <View style={styles.previewHeader}>
                <Text style={styles.previewTitle}>PROJECTED BALANCES</Text>
              </View>

              <View style={styles.previewRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.previewLabel}>SOURCE ({fromAccount.name})</Text>
                  <Text style={[styles.previewBalance, { color: fromNewBalance < 0 ? colors.danger : colors.textPrimary }]}>
                    {format(fromNewBalance, fromAccount.currency)}
                  </Text>
                </View>
                <View style={styles.previewArrowBox}>
                  <Text style={styles.previewDiffText}>-{format(transferVal, fromAccount.currency)}</Text>
                </View>
              </View>

              <View style={styles.previewRowDivider} />

              <View style={styles.previewRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.previewLabel}>DESTINATION ({toAccount.name})</Text>
                  <Text style={[styles.previewBalance, { color: colors.primary }]}>
                    {format(toNewBalance, toAccount.currency)}
                  </Text>
                </View>
                <View style={styles.previewArrowBox}>
                  <Text style={[styles.previewDiffText, { color: colors.primary }]}>+{format(transferVal, toAccount.currency)}</Text>
                </View>
              </View>

              {isInsufficient && (
                <View style={styles.warningBox}>
                  <AlertTriangle size={13} color={colors.danger} />
                  <Text style={styles.warningText}>
                    Note: Transfer amount exceeds current available balance in {fromAccount.name}.
                  </Text>
                </View>
              )}
            </Card>
          )}

          <Button
            title="EXECUTE TRANSFER"
            onPress={handleExecuteTransfer}
            loading={createTxMutation.isPending}
            style={{ marginTop: 8 }}
          />
        </ScrollView>
      )}

      {/* Account Picker Modal */}
      <Modal
        transparent
        visible={activePickerModal !== null}
        animationType="fade"
        onRequestClose={() => setActivePickerModal(null)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => setActivePickerModal(null)}
        >
          <Card style={styles.pickerModalCard}>
            <View style={styles.pickerModalHeader}>
              <Text style={styles.pickerModalTitle}>
                {activePickerModal === 'from' ? 'SELECT SOURCE ACCOUNT' : 'SELECT DESTINATION ACCOUNT'}
              </Text>
              <TouchableOpacity onPress={() => setActivePickerModal(null)}>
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
                      style={[styles.pickerItem, isSelected && styles.pickerItemSelected]}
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
                        <View style={[styles.dropdownIconBox, { backgroundColor: isSelected ? `${colors.primary}30` : `${colors.border}40` }]}>
                          <Wallet size={16} color={isSelected ? colors.primary : colors.textMuted} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.pickerItemName, isSelected && styles.pickerItemNameSelected]}>
                            {acc.name}
                          </Text>
                          <Text style={styles.pickerItemSubtext}>
                            {acc.provider || acc.type?.toUpperCase()} • Balance: {format(Number(acc.balance || 0), acc.currency)}
                          </Text>
                        </View>
                      </View>
                      {isSelected && <Check size={18} color={colors.primary} />}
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
  container: { flex: 1, backgroundColor: colors.background },
  loaderContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 2,
    borderBottomColor: colors.borderStrong,
  },
  headerSubtitle: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.primary,
    marginBottom: 2,
  },
  headerTitle: {
    ...typography.heading.lg,
    color: colors.textPrimary,
  },
  content: {
    padding: 16,
    paddingBottom: 50,
  },
  sectionCard: {
    padding: 14,
    marginBottom: 12,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
  },
  sectionTitle: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.primary,
    marginBottom: 10,
  },
  fieldLabel: {
    ...typography.monoPrimary.tiny,
    fontSize: 8.5,
    color: colors.textMuted,
    marginBottom: 6,
  },
  accountSelectorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  accountChip: {
    flex: 1,
    minWidth: 140,
    padding: 10,
    borderRadius: 2,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
  },
  accountChipSelectedFrom: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  accountChipSelectedTo: {
    backgroundColor: colors.secondary,
    borderColor: colors.secondary,
  },
  accountChipDisabled: {
    opacity: 0.4,
  },
  chipTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  chipName: {
    ...typography.monoPrimary.tiny,
    fontSize: 10,
    color: colors.textPrimary,
    fontWeight: '700',
    flex: 1,
  },
  chipNameSelected: {
    color: colors.background,
  },
  chipBalance: {
    ...typography.monoPrimary.sm,
    fontSize: 11,
    color: colors.textMuted,
  },
  chipBalanceSelected: {
    color: colors.background,
    fontWeight: '800',
  },
  directionDivider: {
    alignSelf: 'center',
    paddingVertical: 6,
  },
  presetRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 10,
    marginTop: -4,
  },
  presetChip: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 2,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
  },
  presetChipText: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.primary,
    fontWeight: '700',
  },
  previewCard: {
    padding: 14,
    marginBottom: 14,
    borderWidth: 1.5,
    borderColor: colors.primary,
    backgroundColor: `${colors.primary}08`,
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  previewTitle: {
    ...typography.monoPrimary.label,
    fontSize: 9.5,
    color: colors.primary,
  },
  previewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  previewLabel: {
    ...typography.monoPrimary.tiny,
    fontSize: 8.5,
    color: colors.textMuted,
    marginBottom: 2,
  },
  previewBalance: {
    ...typography.monoPrimary.label,
    fontSize: 14,
    fontWeight: '800',
  },
  previewArrowBox: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 2,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  previewDiffText: {
    ...typography.monoPrimary.tiny,
    fontSize: 10,
    color: colors.danger,
    fontWeight: '800',
  },
  previewRowDivider: {
    height: 1,
    backgroundColor: colors.borderStrong,
    marginVertical: 8,
  },
  warningBox: {
    marginTop: 8,
    padding: 8,
    borderRadius: 2,
    backgroundColor: `${colors.danger}15`,
    borderWidth: 1,
    borderColor: `${colors.danger}40`,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  warningText: {
    flex: 1,
    ...typography.body.sm,
    fontSize: 10.5,
    color: colors.danger,
  },
  dropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 2,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    marginBottom: 4,
  },
  dropdownTriggerFrom: {
    borderColor: colors.primary,
  },
  dropdownTriggerTo: {
    borderColor: colors.secondary,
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
    borderRadius: 2,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dropdownAccountName: {
    ...typography.heading.sm,
    fontSize: 13,
    color: colors.textPrimary,
  },
  dropdownSubtext: {
    ...typography.monoPrimary.tiny,
    fontSize: 9.5,
    color: colors.textMuted,
    marginTop: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(9, 13, 22, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  pickerModalCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    borderRadius: 2,
    padding: 16,
  },
  pickerModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 10,
    borderBottomWidth: 1.5,
    borderBottomColor: colors.borderStrong,
  },
  pickerModalTitle: {
    ...typography.monoPrimary.label,
    fontSize: 11,
    color: colors.primary,
  },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 2,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderStrong,
  },
  pickerItemSelected: {
    backgroundColor: `${colors.primary}12`,
  },
  pickerItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  pickerItemName: {
    ...typography.heading.sm,
    fontSize: 13,
    color: colors.textPrimary,
  },
  pickerItemNameSelected: {
    color: colors.primary,
    fontWeight: '800',
  },
  pickerItemSubtext: {
    ...typography.monoPrimary.tiny,
    fontSize: 9.5,
    color: colors.textMuted,
    marginTop: 1,
  },
});
