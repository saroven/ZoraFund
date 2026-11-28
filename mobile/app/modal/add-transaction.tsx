import { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Switch,
} from 'react-native';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  X,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  ArrowUpDown,
  Trash2,
  AlertCircle,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Wallet,
} from 'lucide-react-native';
import {
  promptReceiptPicker,
  appendReceiptToFormData,
  discardLocalReceipt,
} from '../../src/utils/receiptPicker';
import { generateUuid } from '../../src/utils/uuid';
import { useAccounts } from '../../src/api/hooks/useAccounts';
import { useContacts } from '../../src/api/hooks/useContacts';
import { useCreateLending } from '../../src/api/hooks/useLendings';
import {
  useCategories,
  useCreateTransaction,
  useUpdateTransaction,
  useDeleteTransaction,
  useTransaction,
  useUploadReceipt,
  useDeleteReceipt,
  useTransactionTags,
} from '../../src/api/hooks/useTransactions';

import { useEntitlements } from '../../src/hooks/useEntitlements';
import { useReceiptCaptureStore } from '../../src/store/receiptCaptureStore';
import { useTranslation } from '../../src/store/languageStore';
import { usePendingSelectionStore } from '../../src/store/pendingSelectionStore';
import { useNetworkStore } from '../../src/store/networkStore';
import { useToastStore } from '../../src/store/toastStore';
import { OFFLINE_RECEIPT_KEY } from '../../src/utils/transactionPayload';
import type { Account, Transaction } from '../../src/api/client';
import { AmountInput } from '../../src/components/ui/AmountInput';
import { Input } from '../../src/components/ui/Input';
import { DatePicker } from '../../src/components/ui/DatePicker';
import { Button } from '../../src/components/ui/Button';
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { MoneyText } from '../../src/components/ui/MoneyText';
import { ReceiptAttachmentField } from '../../src/components/transactions/ReceiptAttachmentField';
import { TransactionPickerModal } from '../../src/components/transactions/TransactionPickerModal';
import { useTheme } from '../../src/theme/useTheme';
import { typography } from '../../src/theme/typography';
import { getErrorMessage } from '../../src/utils/errorMessage';
import { validateAmountText, parseValidatedAmount } from '../../src/utils/moneyValidation';
import { formatCurrency } from '../../src/utils/currency';
import { todayYMD } from '../../src/utils/dates';
import {
  buildTransactionPayload,
  type TransactionKind,
  type TransactionFormPayload,
} from '../../src/utils/transactionPayload';


export default function AddTransactionModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { t } = useTranslation();
  const idempotencyKeyRef = useRef<string>(generateUuid());
  const params = useLocalSearchParams<{ id?: string; type?: string; duplicateId?: string }>();
  const isEdit = !!params.id;
  const isDuplicate = !isEdit && !!params.duplicateId;

  const [type, setType] = useState<TransactionKind>((params.type as TransactionKind) || 'expense');
  const [amount, setAmount] = useState('');
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [selectedToAccountId, setSelectedToAccountId] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [payee, setPayee] = useState('');
  const [description, setDescription] = useState('');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');
  const [tags, setTags] = useState('');
  const [transactionDate, setTransactionDate] = useState(todayYMD());
  const [generalError, setGeneralError] = useState('');
  const [showMoreDetails, setShowMoreDetails] = useState(false);
  const [splitEnabled, setSplitEnabled] = useState(false);
  const [splitContactId, setSplitContactId] = useState('');
  const [splitBorrowerName, setSplitBorrowerName] = useState('');
  const [splitAmount, setSplitAmount] = useState('');
  const [splitAmountTouched, setSplitAmountTouched] = useState(false);

  const [receiptFile, setReceiptFile] = useState<{ uri: string; filename: string; mimeType: string } | null>(null);
  const [existingReceiptUrl, setExistingReceiptUrl] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      const uri = useReceiptCaptureStore.getState().consumePendingUri();
      if (uri) {
        const filename = uri.split('/').pop() || 'receipt.jpg';
        setReceiptFile({ uri, filename, mimeType: 'image/jpeg' });
      }
    }, [])
  );

  const { hasFeature } = useEntitlements();
  const canUploadReceipt = hasFeature('receipt_upload');

  const { data: accountsData, isLoading: accountsLoading } = useAccounts();
  const accounts = accountsData?.accounts ?? [];
  const { data: contacts = [] } = useContacts();
  const { data: categories = [], isLoading: isCategoriesLoading } = useCategories();
  const { data: existingTx } = useTransaction(params.id || params.duplicateId);
  const { data: availableTags = [] } = useTransactionTags();

  const [activePicker, setActivePicker] = useState<'account' | 'toAccount' | 'category' | null>(null);

  const createMutation = useCreateTransaction();
  const createLending = useCreateLending();
  const updateMutation = useUpdateTransaction();
  const deleteMutation = useDeleteTransaction();
  const uploadReceiptMutation = useUploadReceipt();
  const deleteReceiptMutation = useDeleteReceipt();

  const isPending =
    createMutation.isPending ||
    updateMutation.isPending ||
    deleteMutation.isPending ||
    uploadReceiptMutation.isPending;

  useEffect(() => {
    if (existingTx && (isEdit || isDuplicate)) {
      const tx: Transaction = existingTx;
      const txType: TransactionKind = (tx.type === 'credit' || tx.type === 'income') ? 'income' : tx.type === 'transfer' ? 'transfer' : 'expense';
      setType(txType);
      setAmount(String(tx.amount || ''));
      setSelectedAccountId(tx.account?.id || tx.account_id || '');
      setSelectedToAccountId(tx.to_account?.id || tx.to_account_id || '');
      setSelectedCategoryId(tx.category?.id || tx.category_id || '');
      setPayee(tx.payee || '');
      setDescription(tx.description || '');
      setReference(isEdit ? (tx.reference || '') : '');
      setNotes(tx.notes || '');
      setTags(Array.isArray(tx.tags) ? tx.tags.join(', ') : (tx.tags || ''));
      if (isEdit && tx.transaction_date) {
        setTransactionDate(tx.transaction_date.split('T')[0]);
      }
      if (isEdit && tx.receipt_url) {
        setExistingReceiptUrl(tx.receipt_url);
      }
    }
  }, [existingTx, isEdit, isDuplicate]);

  useEffect(() => {
    if (accounts.length === 1 && !selectedAccountId) {
      setSelectedAccountId(accounts[0].id || '');
    }
  }, [accounts, selectedAccountId]);

  useEffect(() => {
    const store = usePendingSelectionStore.getState();
    if (store.pendingAccountId) {
      if (accounts.some((a) => a.id === store.pendingAccountId)) {
        setSelectedAccountId(store.consumeAccount() || '');
      } else if (!accountsLoading) {
        store.consumeAccount();
      }
    }
    if (store.pendingCategoryId) {
      if (categories.some((c) => c.id === store.pendingCategoryId)) {
        setSelectedCategoryId(store.consumeCategory() || '');
      } else if (!isCategoriesLoading) {
        store.consumeCategory();
      }
    }
  }, [accounts, categories, accountsLoading, isCategoriesLoading]);

  const filteredCategories = categories.filter((c) => {
    const catType = (c.type || '').toLowerCase();
    if (type === 'expense') return catType === 'expense' || catType === 'debit' || !catType;
    if (type === 'income') return catType === 'income' || catType === 'credit' || !catType;
    return true;
  });

  const selectedAccount = accounts.find((a) => a.id === selectedAccountId);
  const currency = selectedAccount?.currency || accounts[0]?.currency || 'BDT';
  const selectedToAccount = accounts.find((a) => a.id === selectedToAccountId);
  const selectedCategory = filteredCategories.find((c) => c.id === selectedCategoryId);

  const parsedAmount = (() => {
    try {
      const v = parseValidatedAmount(amount);
      return Number.isFinite(v) && v > 0 ? v : null;
    } catch {
      return null;
    }
  })();

  const accountBalance = Number(selectedAccount?.balance);
  const overspend =
    type === 'expense' && parsedAmount !== null && Number.isFinite(accountBalance) && parsedAmount > accountBalance
      ? parsedAmount - accountBalance
      : null;

  const submitTitle = (() => {
    const verb = isEdit ? 'Update' : 'Record';
    if (parsedAmount !== null) {
      return `${verb} ${formatCurrency(parsedAmount, currency)}`;
    }
    if (isEdit) return 'Update Transaction';
    return type === 'expense' ? 'Record Expense' : type === 'income' ? 'Record Income' : 'Record Transfer';
  })();

  const providerSubtext = (acc: Account) =>
    acc?.institution_name || acc?.provider || acc?.type?.toUpperCase() || 'ACCOUNT';

  const accountSubtext = (acc: Account) => {
    const provider = acc?.institution_name || acc?.provider || acc?.type?.toUpperCase() || 'ACCOUNT';
    const bal = Number(acc?.balance);
    return Number.isFinite(bal)
      ? `${provider} • Balance: ${formatCurrency(bal, acc?.currency || 'BDT')}`
      : provider;
  };

  const handlePickReceipt = () => {
    promptReceiptPicker({
      canUploadReceipt,
      onSelect: (file) => setReceiptFile(file),
      onCameraPress: () => router.push('/modal/camera-capture'),
    });
  };

  const handleSwapAccounts = () => {
    if (!selectedAccountId || !selectedToAccountId || selectedAccountId === selectedToAccountId) return;
    setSelectedAccountId(selectedToAccountId);
    setSelectedToAccountId(selectedAccountId);
  };

  const handleSubmit = async () => {
    if (isPending) return;
    setGeneralError('');

    const amountErr = validateAmountText(amount, { label: 'Amount' });
    if (amountErr) {
      setGeneralError(amountErr);
      return;
    }
    const submitAmount = parseValidatedAmount(amount);

    if (accounts.length === 0) {
      useToastStore.getState().showConfirm({
        title: 'No Account Found',
        message:
          'You need to create at least one account (e.g. Bank, Cash, or Wallet) before recording transactions.',
        confirmText: 'Create Account Now',
        cancelText: 'Cancel',
        onConfirm: () => router.push('/modal/account-form'),
      });
      return;
    }

    const accountId = selectedAccountId;
    if (!accountId) {
      setGeneralError('Please select an account.');
      return;
    }

    const result = buildTransactionPayload({
      type,
      parsedAmount: submitAmount,
      accountId,
      toAccountId: selectedToAccountId,
      categoryId: selectedCategoryId,
      transactionDate,
      payee,
      description,
      reference,
      notes,
      tags,
      categories,
      accounts,
    });
    if (!result.ok) {
      setGeneralError(result.error);
      return;
    }
    const payload = result.payload;

    let requestPayload: TransactionFormPayload | FormData = payload;
    const isOnline = useNetworkStore.getState().isConnected;

    if (receiptFile && !isOnline) {
      requestPayload[OFFLINE_RECEIPT_KEY] = {
        uri: receiptFile.uri,
        filename: receiptFile.filename,
        mimeType: receiptFile.mimeType,
      };
    }

    if (receiptFile && isOnline) {
      const formData = new FormData();
      Object.entries(payload).forEach(([key, val]) => {
        if (val !== undefined && val !== null) {
          if (Array.isArray(val)) {
            val.forEach((item, index) => formData.append(`${key}[${index}]`, String(item)));
          } else if (typeof val === 'boolean') {
            formData.append(key, val ? '1' : '0');
          } else {
            formData.append(key, String(val));
          }
        }
      });

      await appendReceiptToFormData(formData, receiptFile, 'receipt');
      requestPayload = formData;
    }

    try {
      if (isEdit && params.id) {
        await updateMutation.mutateAsync({ id: params.id, payload: requestPayload });
      } else {
        await createMutation.mutateAsync({
          payload: requestPayload,
          idempotencyKey: idempotencyKeyRef.current,
        });
        if (splitEnabled && type === 'expense' && splitBorrowerName.trim()) {
          const share = parseValidatedAmount(splitAmount);
          if (share > 0 && parsedAmount !== null && share < parsedAmount) {
            await createLending.mutateAsync({
              contact_id: splitContactId || null,
              borrower_name: splitBorrowerName.trim(),
              principal_amount: share,
              account_id: null,
              lent_on: transactionDate,
              purpose: description.trim() || 'Shared expense',
            });
          }
        }
      }

      if (!isOnline) {
        useToastStore.getState().showToast({
          type: 'info',
          title: receiptFile ? 'Saved Offline — Receipt Queued' : 'Saved Offline',
          message: 'Will sync automatically when you are back online.',
        });
      } else if (receiptFile) {
        void discardLocalReceipt(receiptFile.uri);
      }
      router.back();
    } catch (err: unknown) {
      setGeneralError(getErrorMessage(err, 'Failed to save transaction. Please check inputs.'));
    }
  };

  const handleDelete = () => {
    if (!params.id || isPending) return;
    useToastStore.getState().showConfirm({
      title: 'Delete Transaction',
      message: 'Are you sure you want to delete this transaction record?',
      confirmText: 'Delete',
      isDestructive: true,
      onConfirm: async () => {
        try {
          await deleteMutation.mutateAsync(params.id!);
          useToastStore.getState().showToast({
            type: 'success',
            title: 'Transaction Deleted',
            message: 'Transaction was removed.',
          });
          router.back();
        } catch (err: unknown) {
          useToastStore.getState().showToast({
            type: 'error',
            title: 'Delete Failed',
            message: getErrorMessage(err, 'Failed to delete transaction.'),
          });
          setGeneralError(getErrorMessage(err, 'Failed to delete transaction.'));
        }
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
        <View style={[styles.header, { borderBottomColor: colors.borderSubtle }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>
              {isEdit ? 'Edit Transaction' : 'New Transaction'}
            </Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              {type === 'expense' ? 'Money out' : type === 'income' ? 'Money in' : 'Move between accounts'}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.closeButton}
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
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom + 20, 40) },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          {generalError ? (
            <View style={[styles.errorBanner, { backgroundColor: `${colors.danger}15`, borderColor: `${colors.danger}40` }]}>
              <AlertCircle size={16} color={colors.danger} />
              <Text style={[styles.errorBannerText, { color: colors.danger }]}>{generalError}</Text>
            </View>
          ) : null}

          <View style={styles.typeSelector}>
            {(
              [
                { key: 'expense', label: t('form.tx.expense'), Icon: ArrowUpRight },
                { key: 'income', label: t('form.tx.income'), Icon: ArrowDownLeft },
                { key: 'transfer', label: t('form.tx.transfer'), Icon: ArrowLeftRight },
              ] as const
            ).map(({ key, label, Icon }) => {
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
                  <Text style={[styles.typeText, { color: active ? tone : colors.textMuted }]}>
                    {label}
                  </Text>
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
              autoFocus={!isEdit}
            />
            {overspend !== null ? (
              <View style={[styles.overspendRow, { backgroundColor: `${colors.danger}12`, borderColor: `${colors.danger}40` }]}>
                <AlertTriangle size={13} color={colors.danger} />
                <Text style={[styles.overspendText, { color: colors.danger }]} numberOfLines={2}>
                  Exceeds {selectedAccount?.name || 'account'} balance by{' '}
                  {formatCurrency(overspend, currency)}
                </Text>
              </View>
            ) : selectedAccount && parsedAmount !== null ? (
              <Text style={[styles.balanceLine, { color: colors.textMuted }]} numberOfLines={1}>
                {selectedAccount.name} • {formatCurrency(Number(selectedAccount.balance) || 0, currency)} available
              </Text>
            ) : null}
          </View>

          {accounts.length === 0 ? (
            <View style={[styles.noAccountBox, { backgroundColor: `${colors.warning}15`, borderColor: `${colors.warning}50` }]}>
              <View style={styles.noAccountHeader}>
                <AlertCircle size={15} color={colors.warning} />
                <Text style={[styles.noAccountTitle, { color: colors.warning }]}>No Accounts Found</Text>
              </View>
              <Text style={[styles.noAccountSubtext, { color: colors.textSecondary }]}>
                You need at least one account (e.g. Bank, Cash, Mobile Wallet) to record transactions.
              </Text>
              <TouchableOpacity
                style={[styles.createAccountBtn, { backgroundColor: colors.primary }]}
                onPress={() => router.push('/modal/account-quick-add')}
                activeOpacity={0.8}
              >
                <Text style={[styles.createAccountBtnText, { color: colors.textInverse }]}>Create Account</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <View style={styles.accountLabelRow}>
                <Text style={[styles.sectionLabel, { color: colors.textSecondary, marginBottom: 0 }]}>
                  {type === 'transfer' ? 'From' : 'Account'}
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
                    {selectedAccount ? providerSubtext(selectedAccount) : 'Tap to select account'}
                  </Text>
                </View>
                {selectedAccount && (
                  <MoneyText
                    value={Number(selectedAccount.balance) || 0}
                    currency={selectedAccount.currency || 'BDT'}
                    variant="sm"
                    tone="neutral"
                    style={{ flexShrink: 0 }}
                  />
                )}
                <ChevronDown size={16} color={colors.textMuted} />
              </TouchableOpacity>

              {type === 'transfer' && (
                <>
                  <View style={styles.swapRow}>
                    <TouchableOpacity
                      style={[styles.swapBtn, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}
                      onPress={handleSwapAccounts}
                      activeOpacity={0.8}
                      accessibilityRole="button"
                      accessibilityLabel="Swap from and to accounts"
                    >
                      <ArrowUpDown size={14} color={colors.textSecondary} />
                      <Text style={[styles.swapText, { color: colors.textSecondary }]}>Swap</Text>
                    </TouchableOpacity>
                  </View>
                  <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>To</Text>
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
                        {selectedToAccount ? providerSubtext(selectedToAccount) : 'Tap to select destination'}
                      </Text>
                    </View>
                    {selectedToAccount && (
                      <MoneyText
                        value={Number(selectedToAccount.balance) || 0}
                        currency={selectedToAccount.currency || 'BDT'}
                        variant="sm"
                        tone="neutral"
                        style={{ flexShrink: 0 }}
                      />
                    )}
                    <ChevronDown size={16} color={colors.textMuted} />
                  </TouchableOpacity>
                </>
              )}
            </>
          )}

          {type !== 'transfer' && (
            <>
              <View style={styles.categoryHeaderRow}>
                <Text style={[styles.sectionLabel, { color: colors.textSecondary, marginBottom: 0 }]}>{t('form.tx.category')}</Text>
                <TouchableOpacity
                  onPress={() => router.push({ pathname: '/modal/category-quick-add', params: { type } })}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  accessibilityRole="button"
                  accessibilityLabel="Quick add category"
                >
                  <Text style={[styles.newCategoryToggle, { color: colors.primary }]}>+ New</Text>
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
                    {selectedCategory?.name || (isCategoriesLoading ? t('common.loading') : t('form.tx.selectCategory'))}
                  </Text>
                  <Text style={[styles.accountSubtext, { color: colors.textMuted }]} numberOfLines={1}>
                    {type === 'expense' ? 'Expense' : 'Income'} • Tap to change
                  </Text>
                </View>
                <ChevronDown size={16} color={colors.textMuted} />
              </TouchableOpacity>
            </>
          )}

          <Input
            label={t('form.tx.description')}
            placeholder="e.g. Starburst Supermarket, Uber, Rent"
            value={description}
            onChangeText={setDescription}
            maxLength={500}
          />

          <TouchableOpacity
            style={[styles.moreDetailsToggle, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}
            onPress={() => setShowMoreDetails(!showMoreDetails)}
            activeOpacity={0.7}
          >
            {showMoreDetails ? <ChevronUp size={14} color={colors.primary} /> : <ChevronDown size={14} color={colors.primary} />}
            <Text style={[styles.moreDetailsText, { color: colors.primary }]}>
              {showMoreDetails ? t('form.tx.hideDetails') : t('form.tx.moreDetails')}
            </Text>
          </TouchableOpacity>

          {showMoreDetails && (
            <View style={styles.moreDetailsContainer}>
              <DatePicker
                label="Date"
                value={transactionDate}
                onChange={setTransactionDate}
                maximumDate={new Date()}
              />

              <Input
                label={t('form.tx.payee')}
                placeholder="e.g. Starburst Supermarket, Uber, Amazon"
                value={payee}
                onChangeText={setPayee}
                maxLength={255}
              />

              <Input
                label={t('form.tx.reference')}
                placeholder="e.g. TXN-984210"
                value={reference}
                onChangeText={setReference}
                maxLength={255}
              />

              <Input
                label={t('form.tx.notes')}
                placeholder="Additional comments or context..."
                value={notes}
                onChangeText={setNotes}
                maxLength={2000}
                multiline
                numberOfLines={2}
              />

              <Input
                label={t('form.tx.tags')}
                placeholder="food, grocery, essential"
                value={tags}
                onChangeText={setTags}
              />
              {availableTags.length > 0 && (
                <View style={styles.tagsContainer}>
                  {availableTags.slice(0, 12).map((tag) => {
                    const currentTags = tags.split(',').map((t) => t.trim()).filter(Boolean);
                    const isSelected = currentTags.includes(tag);
                    return (
                      <TouchableOpacity
                        key={tag}
                        onPress={() => {
                          const current = tags.split(',').map((t) => t.trim()).filter(Boolean);
                          const next = isSelected
                            ? current.filter((t) => t !== tag)
                            : [...current, tag];
                          setTags(next.join(', '));
                        }}
                        style={[
                          styles.tagPill,
                          {
                            borderColor: isSelected ? colors.primary : colors.borderSubtle,
                            backgroundColor: isSelected ? `${colors.primary}20` : colors.surface,
                          },
                        ]}
                      >
                        <Text style={[styles.tagPillText, { color: isSelected ? colors.primary : colors.textMuted }]}>
                          #{tag}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}

              {type === 'expense' && !isEdit && (
                <View style={{ marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.borderSubtle }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <View style={{ flex: 1, paddingRight: 10 }}>
                      <Text style={{ fontSize: 13, fontWeight: '600', color: colors.textPrimary }}>
                        {t('form.tx.splitToggle')}
                      </Text>
                      <Text style={{ fontSize: 11, color: colors.textMuted, marginTop: 2 }}>
                        {t('form.tx.splitDesc')}
                      </Text>
                    </View>
                    <Switch
                      value={splitEnabled}
                      onValueChange={(next) => {
                        setSplitEnabled(next);
                        if (next && !splitAmountTouched && parsedAmount && parsedAmount > 0) {
                          setSplitAmount((parsedAmount / 2).toFixed(2));
                        }
                      }}
                      trackColor={{ false: colors.surfaceElevated, true: colors.primary }}
                      thumbColor={colors.white}
                    />
                  </View>

                  {splitEnabled && (
                    <View style={{ marginTop: 10 }}>
                      {contacts.length > 0 && (
                        <View style={styles.tagsContainer}>
                          {contacts.slice(0, 6).map((c) => {
                            const selected = splitContactId === c.id;
                            return (
                              <TouchableOpacity
                                key={c.id}
                                onPress={() => {
                                  if (selected) {
                                    setSplitContactId('');
                                  } else {
                                    setSplitContactId(c.id);
                                    setSplitBorrowerName(c.name);
                                  }
                                }}
                                style={[
                                  styles.tagPill,
                                  {
                                    borderColor: selected ? colors.primary : colors.borderSubtle,
                                    backgroundColor: selected ? `${colors.primary}20` : colors.surface,
                                  },
                                ]}
                              >
                                <Text style={[styles.tagPillText, { color: selected ? colors.primary : colors.textMuted }]}>
                                  {c.name}
                                </Text>
                              </TouchableOpacity>
                            );
                          })}
                        </View>
                      )}
                      <Input
                        label={t('form.tx.splitPerson')}
                        placeholder="e.g. Rahim"
                        value={splitBorrowerName}
                        onChangeText={(v) => {
                          setSplitBorrowerName(v);
                          const match = contacts.find((c) => c.id === splitContactId);
                          if (match && match.name !== v) setSplitContactId('');
                        }}
                      />
                      <Input
                        label={t('form.tx.splitAmount')}
                        placeholder="0.00"
                        keyboardType="decimal-pad"
                        value={splitAmount}
                        onChangeText={(v) => {
                          setSplitAmountTouched(true);
                          setSplitAmount(v);
                        }}
                      />
                    </View>
                  )}
                </View>
              )}

              <ReceiptAttachmentField
                receiptFile={receiptFile}
                existingReceiptUrl={existingReceiptUrl}
                canUploadReceipt={canUploadReceipt}
                onPick={handlePickReceipt}
                onRemoveNew={() => setReceiptFile(null)}
                onRemoveExisting={() => {
                  useToastStore.getState().showConfirm({
                    title: 'Remove Receipt',
                    message: 'Are you sure you want to remove this attached receipt?',
                    confirmText: 'Remove',
                    isDestructive: true,
                    onConfirm: () => {
                      if (params.id) {
                        deleteReceiptMutation.mutate(params.id);
                      }
                      setExistingReceiptUrl(null);
                    },
                  });
                }}
              />
            </View>
          )}
        </ScrollView>

        <View
          style={[
            styles.bottomBar,
            {
              backgroundColor: colors.surface,
              borderTopColor: colors.borderSubtle,
              paddingBottom: Math.max(insets.bottom + 8, 14),
            },
          ]}
        >
          <Button
            title={submitTitle}
            onPress={() => void handleSubmit()}
            loading={isPending}
          />

          {isEdit && (
            <TouchableOpacity
              style={[
                styles.deleteBtn,
                { borderColor: `${colors.danger}40`, backgroundColor: `${colors.danger}15` },
                isPending && { opacity: 0.5 },
              ]}
              onPress={handleDelete}
              disabled={isPending}
            >
              <Trash2 size={14} color={colors.danger} />
              <Text style={[styles.deleteBtnText, { color: colors.danger }]}>Delete Transaction</Text>
            </TouchableOpacity>
          )}
        </View>

        <TransactionPickerModal
          activePicker={activePicker}
          onClose={() => setActivePicker(null)}
          type={type}
          filteredCategories={filteredCategories}
          totalCategoriesCount={categories.length}
          isCategoriesLoading={isCategoriesLoading}
          selectedCategoryId={selectedCategoryId}
          onSelectCategory={setSelectedCategoryId}
          accounts={accounts}
          selectedAccountId={selectedAccountId}
          selectedToAccountId={selectedToAccountId}
          onSelectAccount={(id) => {
            setSelectedAccountId(id);
            if (id === selectedToAccountId) {
              const other = accounts.find((a) => a.id !== id);
              setSelectedToAccountId(other?.id || '');
            }
          }}
          onSelectToAccount={setSelectedToAccountId}
          accountSubtext={accountSubtext}
        />
      </KeyboardAvoidingView>
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  title: {
    ...typography.heading.md,
    fontWeight: '700',
  },
  subtitle: {
    ...typography.body.xs,
    fontSize: 12,
    marginTop: 2,
  },
  closeButton: {
    padding: 4,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 16,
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
  overspendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginTop: 4,
  },
  overspendText: {
    flex: 1,
    ...typography.body.xs,
    fontSize: 12,
    fontWeight: '600',
  },
  balanceLine: {
    ...typography.body.xs,
    fontSize: 11,
    marginTop: 8,
  },
  sectionLabel: {
    ...typography.body.sm,
    marginBottom: 8,
    fontWeight: '500',
  },
  accountLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  quickAddToggle: {
    ...typography.body.sm,
    fontWeight: '600',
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
  swapRow: {
    alignItems: 'center',
    marginTop: -10,
    marginBottom: 6,
  },
  swapBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
  },
  swapText: {
    ...typography.body.xs,
    fontSize: 11,
    fontWeight: '600',
  },
  categoryHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  newCategoryToggle: {
    ...typography.body.sm,
    fontWeight: '600',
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
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: -8,
    marginBottom: 12,
  },
  tagPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
  },
  tagPillText: {
    fontSize: 11,
    fontFamily: typography.mono,
  },
  bottomBar: {
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
    gap: 8,
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
  },
  deleteBtnText: {
    ...typography.body.sm,
    fontWeight: '600',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    marginBottom: 16,
  },
  errorBannerText: {
    flex: 1,
    ...typography.body.sm,
  },
  noAccountBox: {
    borderWidth: 1,
    padding: 14,
    borderRadius: 8,
    marginBottom: 16,
  },
  noAccountHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  noAccountTitle: {
    ...typography.body.md,
    fontWeight: '700',
  },
  noAccountSubtext: {
    ...typography.body.sm,
    marginBottom: 10,
    lineHeight: 16,
  },
  createAccountBtn: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 6,
    alignItems: 'center',
  },
  createAccountBtnText: {
    ...typography.body.sm,
    fontWeight: '700',
  },
  inputLabel: {
    ...typography.body.sm,
    marginBottom: 8,
    marginTop: 4,
    fontWeight: '500',
  },
});
