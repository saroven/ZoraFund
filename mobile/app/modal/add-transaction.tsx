import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Pressable,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Switch,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { Image } from 'expo-image';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  X,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  Trash2,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Paperclip,
  Camera,
  Lock,
  FileText,
  Wallet,
  Check,
} from 'lucide-react-native';
import {
  promptReceiptPicker,
  appendReceiptToFormData,
  discardLocalReceipt,
} from '../../src/utils/receiptPicker';
import { generateUuid } from '../../src/utils/uuid';
import { useAccounts } from '../../src/api/hooks/useAccounts';
import {
  useCategories,
  useCreateCategory,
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
import { useNetworkStore } from '../../src/store/networkStore';
import { useToastStore } from '../../src/store/toastStore';
import { OFFLINE_RECEIPT_KEY } from '../../src/api/batchSync';
import type { Account, Schemas, Transaction } from '../../src/api/client';
import { AmountInput } from '../../src/components/ui/AmountInput';
import { Input } from '../../src/components/ui/Input';
import { Card } from '../../src/components/ui/Card';
import { DatePicker } from '../../src/components/ui/DatePicker';
import { Button } from '../../src/components/ui/Button';
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { useTheme } from '../../src/theme/useTheme';
import { typography } from '../../src/theme/typography';
import { getErrorMessage } from '../../src/utils/errorMessage';
import { validateAmountText, validateTransferAccounts, parseValidatedAmount } from '../../src/utils/moneyValidation';
import { formatCurrency } from '../../src/utils/currency';
import { resolveMediaUrl } from '../../src/utils/imageUrl';

type TransactionKind = 'expense' | 'income' | 'transfer';

/** Form payload: request schema plus fields the API accepts beyond it. */
type TransactionFormPayload = Schemas['StoreTransactionRequest'] & {
  payee?: string;
  reference?: string;
  notes?: string;
  is_recurring?: boolean;
  [OFFLINE_RECEIPT_KEY]?: { uri: string; filename: string; mimeType: string };
};

export default function AddTransactionModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const idempotencyKeyRef = useRef<string>(generateUuid());
  const params = useLocalSearchParams<{ id?: string; type?: string }>();
  const isEdit = !!params.id;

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
  const [transactionDate, setTransactionDate] = useState(new Date().toISOString().split('T')[0]);
  const [isRecurring, setIsRecurring] = useState(false);
  const [generalError, setGeneralError] = useState('');
  const [showMoreDetails, setShowMoreDetails] = useState(false);

  const [receiptFile, setReceiptFile] = useState<{ uri: string; filename: string; mimeType: string } | null>(null);
  const [existingReceiptUrl, setExistingReceiptUrl] = useState<string | null>(null);

  // Pick up photos captured in the in-app camera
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

  const { data: accountsData } = useAccounts();
  const accounts = accountsData?.accounts ?? [];
  const { data: categories = [], refetch: refetchCategories, isLoading: isCategoriesLoading } = useCategories();
  const { data: existingTx } = useTransaction(params.id);
  const { data: availableTags = [] } = useTransactionTags();

  const [showNewCategory, setShowNewCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [activePicker, setActivePicker] = useState<'account' | 'toAccount' | 'category' | null>(null);

  const createMutation = useCreateTransaction();
  const updateMutation = useUpdateTransaction();
  const deleteMutation = useDeleteTransaction();
  const uploadReceiptMutation = useUploadReceipt();
  const deleteReceiptMutation = useDeleteReceipt();
  const createCategoryMutation = useCreateCategory();

  const isPending =
    createMutation.isPending ||
    updateMutation.isPending ||
    deleteMutation.isPending ||
    uploadReceiptMutation.isPending;

  // Pre-fill existing data in edit mode
  useEffect(() => {
    if (existingTx && isEdit) {
      const tx: Transaction = existingTx;
      const txType: TransactionKind = (tx.type === 'credit' || tx.type === 'income') ? 'income' : tx.type === 'transfer' ? 'transfer' : 'expense';
      setType(txType);
      setAmount(String(tx.amount || ''));
      setSelectedAccountId(tx.account_id || '');
      setSelectedToAccountId(tx.to_account_id || '');
      setSelectedCategoryId(tx.category_id || '');
      setPayee(tx.payee || '');
      setDescription(tx.description || '');
      setReference(tx.reference || '');
      setNotes(tx.notes || '');
      setTags(Array.isArray(tx.tags) ? tx.tags.join(', ') : (tx.tags || ''));
      if (tx.transaction_date) {
        setTransactionDate(tx.transaction_date.split('T')[0]);
      }
      setIsRecurring(!!tx.is_recurring);
      if (tx.receipt_url) {
        setExistingReceiptUrl(tx.receipt_url);
      }
    }
  }, [existingTx, isEdit]);

  // If no account is selected, preselect the first account
  useEffect(() => {
    if (accounts.length > 0 && !selectedAccountId) {
      setSelectedAccountId(accounts[0].id || '');
      if (accounts.length > 1 && !selectedToAccountId) {
        setSelectedToAccountId(accounts[1].id || '');
      }
    }
  }, [accounts, selectedAccountId, selectedToAccountId]);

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

  const handleSubmit = async () => {
    if (isPending) return;
    setGeneralError('');

    const amountErr = validateAmountText(amount, { label: 'Amount' });
    if (amountErr) {
      setGeneralError(amountErr);
      return;
    }
    const parsedAmount = parseValidatedAmount(amount);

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

    const catId = selectedCategoryId || undefined;
    const currentCat = categories.find((c) => c.id === catId);
    const destAccount = accounts.find((a) => a.id === selectedToAccountId);

    const defaultTitle = type === 'transfer'
      ? (destAccount ? `Transfer to ${destAccount.name}` : 'Transfer')
      : (currentCat?.name || (type === 'income' ? 'Income' : 'Expense'));

    const finalDescription = description.trim() || payee.trim() || defaultTitle;

    const payload: TransactionFormPayload = {
      type: type === 'income' ? 'credit' : type === 'expense' ? 'debit' : 'transfer',
      amount: parsedAmount,
      account_id: accountId,
      transaction_date: transactionDate,
      payee: payee.trim() || undefined,
      description: finalDescription,
      reference: reference.trim() || undefined,
      notes: notes.trim() || undefined,
      tags: tags.trim()
        ? [...new Set(tags.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean))].slice(0, 20)
        : undefined,
      is_recurring: isRecurring,
    };

    if (type === 'transfer') {
      const transferErr = validateTransferAccounts(accountId, selectedToAccountId, true);
      if (transferErr) {
        setGeneralError(transferErr);
        return;
      }
      payload.to_account_id = selectedToAccountId;
    } else {
      if (catId) payload.category_id = catId;
    }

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
      }

      if (!isOnline) {
        useToastStore.getState().showToast({
          type: 'info',
          title: receiptFile ? 'Saved Offline — Receipt Queued' : 'Saved Offline',
          message: 'Will sync automatically when you are back online.',
        });
      } else if (receiptFile) {
        // Only safe once the image is actually uploaded — a queued offline
        // mutation still needs this file to upload when connectivity returns.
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
          <Text style={[styles.title, { color: colors.textPrimary }]}>
            {isEdit ? 'Edit Transaction' : 'New Transaction'}
          </Text>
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

          {/* Type Toggle */}
          <View style={styles.typeSelector}>
            <TouchableOpacity
              style={[
                styles.typeButton,
                {
                  backgroundColor: type === 'expense' ? `${colors.expense}15` : colors.surface,
                  borderColor: type === 'expense' ? colors.expense : colors.borderSubtle,
                },
              ]}
              onPress={() => setType('expense')}
              activeOpacity={0.8}
            >
              <ArrowUpRight size={14} color={type === 'expense' ? colors.expense : colors.textMuted} />
              <Text style={[styles.typeText, { color: type === 'expense' ? colors.expense : colors.textMuted }]}>
                Expense
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.typeButton,
                {
                  backgroundColor: type === 'income' ? `${colors.income}15` : colors.surface,
                  borderColor: type === 'income' ? colors.income : colors.borderSubtle,
                },
              ]}
              onPress={() => setType('income')}
              activeOpacity={0.8}
            >
              <ArrowDownLeft size={14} color={type === 'income' ? colors.income : colors.textMuted} />
              <Text style={[styles.typeText, { color: type === 'income' ? colors.income : colors.textMuted }]}>
                Income
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.typeButton,
                {
                  backgroundColor: type === 'transfer' ? `${colors.secondary}15` : colors.surface,
                  borderColor: type === 'transfer' ? colors.secondary : colors.borderSubtle,
                },
              ]}
              onPress={() => setType('transfer')}
              activeOpacity={0.8}
            >
              <ArrowLeftRight size={14} color={type === 'transfer' ? colors.secondary : colors.textMuted} />
              <Text style={[styles.typeText, { color: type === 'transfer' ? colors.secondary : colors.textMuted }]}>
                Transfer
              </Text>
            </TouchableOpacity>
          </View>

          {/* Institutional Amount Input */}
          <AmountInput
            label={`Amount (${currency})`}
            currency={currency}
            value={amount}
            onChangeAmount={setAmount}
            placeholder="0.00"
            autoFocus={!isEdit}
            containerStyle={{ marginBottom: 16 }}
          />

          {/* Account Selector */}
          <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
            {type === 'transfer' ? 'From Account' : 'Account'}
          </Text>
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
                onPress={() => router.push('/modal/account-form')}
                activeOpacity={0.8}
              >
                <Text style={[styles.createAccountBtnText, { color: colors.textInverse }]}>Create Account</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={[styles.dropdownTrigger, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}
              onPress={() => setActivePicker('account')}
              activeOpacity={0.8}
            >
              <View style={styles.dropdownLeft}>
                <View style={[styles.dropdownIconBox, { backgroundColor: `${colors.primary}15`, borderColor: `${colors.primary}30` }]}>
                  <Wallet size={16} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.dropdownAccountName, { color: colors.textPrimary }]} numberOfLines={1}>
                    {selectedAccount?.name || 'Select Account'}
                  </Text>
                  <Text style={[styles.dropdownSubtext, { color: colors.textMuted }]}>
                    {selectedAccount ? accountSubtext(selectedAccount) : 'Tap to select account'}
                  </Text>
                </View>
              </View>
              <ChevronDown size={18} color={colors.primary} />
            </TouchableOpacity>
          )}

          {/* Destination Account selector for Transfer */}
          {type === 'transfer' && (
            <>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>To Account (Destination)</Text>
              <TouchableOpacity
                style={[styles.dropdownTrigger, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}
                onPress={() => setActivePicker('toAccount')}
                activeOpacity={0.8}
              >
                <View style={styles.dropdownLeft}>
                  <View style={[styles.dropdownIconBox, { backgroundColor: `${colors.secondary}15`, borderColor: `${colors.secondary}30` }]}>
                    <Wallet size={16} color={colors.secondary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.dropdownAccountName, { color: colors.textPrimary }]} numberOfLines={1}>
                      {selectedToAccount?.name || 'Select Destination Account'}
                    </Text>
                    <Text style={[styles.dropdownSubtext, { color: colors.textMuted }]}>
                      {selectedToAccount ? accountSubtext(selectedToAccount) : 'Tap to select destination'}
                    </Text>
                  </View>
                </View>
                <ChevronDown size={18} color={colors.secondary} />
              </TouchableOpacity>
            </>
          )}

          {/* Category Selector (only for expense/income) */}
          {type !== 'transfer' && (
            <>
              <View style={styles.categoryHeaderRow}>
                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Category</Text>
                <TouchableOpacity onPress={() => setShowNewCategory((v) => !v)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <Text style={[styles.newCategoryToggle, { color: colors.primary }]}>+ New</Text>
                </TouchableOpacity>
              </View>
              <TouchableOpacity
                style={[styles.dropdownTrigger, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}
                onPress={() => setActivePicker('category')}
                activeOpacity={0.8}
              >
                <View style={styles.dropdownLeft}>
                  <View style={[styles.dropdownIconBox, { backgroundColor: `${colors.primary}15`, borderColor: `${colors.primary}30` }]}>
                    <Wallet size={16} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.dropdownAccountName, { color: colors.textPrimary }]} numberOfLines={1}>
                      {selectedCategory?.name || 'Select Category'}
                    </Text>
                    <Text style={[styles.dropdownSubtext, { color: colors.textMuted }]}>
                      {type === 'expense' ? 'Expense' : 'Income'} • Tap to change
                    </Text>
                  </View>
                </View>
                <ChevronDown size={18} color={colors.primary} />
              </TouchableOpacity>

              {showNewCategory && (
                <View style={styles.newCategoryBox}>
                  <Input
                    label="New Category Name"
                    placeholder="e.g. Groceries"
                    value={newCategoryName}
                    onChangeText={setNewCategoryName}
                  />
                  <View style={styles.newCategoryActions}>
                    <Button
                      title="Save Category"
                      loading={createCategoryMutation.isPending}
                      onPress={() => {
                        const trimmed = newCategoryName.trim();
                        if (!trimmed) {
                          setGeneralError('Enter a category name first.');
                          return;
                        }
                        setGeneralError('');
                        createCategoryMutation.mutate(
                          { name: trimmed, type },
                          {
                            onSuccess: async (res) => {
                              const createdId = res.data?.id ?? null;
                              await refetchCategories();
                              if (createdId) setSelectedCategoryId(createdId);
                              setNewCategoryName('');
                              setShowNewCategory(false);
                            },
                            onError: (err: unknown) =>
                              setGeneralError(getErrorMessage(err, 'Failed to create category.')),
                          }
                        );
                      }}
                    />
                    <Button
                      title="Cancel"
                      variant="outline"
                      onPress={() => {
                        setShowNewCategory(false);
                        setNewCategoryName('');
                      }}
                    />
                  </View>
                </View>
              )}
            </>
          )}

          {/* Description Input */}
          <Input
            label="Description / Merchant"
            placeholder="e.g. Starburst Supermarket, Uber, Rent"
            value={description}
            onChangeText={setDescription}
            maxLength={500}
          />

          {/* Expandable Optional Details Toggle */}
          <TouchableOpacity
            style={[styles.moreDetailsToggle, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}
            onPress={() => setShowMoreDetails(!showMoreDetails)}
            activeOpacity={0.7}
          >
            {showMoreDetails ? <ChevronUp size={14} color={colors.primary} /> : <ChevronDown size={14} color={colors.primary} />}
            <Text style={[styles.moreDetailsText, { color: colors.primary }]}>
              {showMoreDetails ? 'Hide optional details' : '+ More details (date, notes, tags)'}
            </Text>
          </TouchableOpacity>

          {showMoreDetails && (
            <View style={styles.moreDetailsContainer}>
              <DatePicker
                label="Date"
                value={transactionDate}
                onChange={setTransactionDate}
                showPresets
              />

              <Input
                label="Payee / Merchant"
                placeholder="e.g. Starburst Supermarket, Uber, Amazon"
                value={payee}
                onChangeText={setPayee}
                maxLength={255}
              />

              <Input
                label="Reference Number"
                placeholder="e.g. TXN-984210"
                value={reference}
                onChangeText={setReference}
                maxLength={255}
              />

              <Input
                label="Notes"
                placeholder="Additional comments or context..."
                value={notes}
                onChangeText={setNotes}
                maxLength={2000}
                multiline
                numberOfLines={2}
              />

              <Input
                label="Tags (comma separated)"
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

              {/* Receipt Attachment Section */}
              <View style={styles.receiptSection}>
                <View style={styles.receiptSectionHeader}>
                  <Paperclip size={14} color={colors.primary} />
                  <Text style={[styles.receiptSectionTitle, { color: colors.textSecondary }]}>
                    Attach Receipt / Invoice
                  </Text>
                </View>

                {receiptFile ? (
                  <View style={[styles.receiptPreviewBox, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
                    <Image source={{ uri: receiptFile.uri }} style={styles.receiptPreviewImage} contentFit="cover" />
                    <View style={styles.receiptPreviewInfo}>
                      <Text style={[styles.receiptFileName, { color: colors.textPrimary }]} numberOfLines={1}>
                        {receiptFile.filename}
                      </Text>
                      <TouchableOpacity onPress={() => setReceiptFile(null)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                        <Text style={[styles.removeReceiptText, { color: colors.danger }]}>Remove</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ) : existingReceiptUrl ? (
                  <View style={[styles.receiptPreviewBox, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
                    {existingReceiptUrl.toLowerCase().endsWith('.pdf') ? (
                      <View style={[styles.pdfPreviewIcon, { backgroundColor: `${colors.primary}15` }]}>
                        <FileText size={20} color={colors.primary} />
                      </View>
                    ) : resolveMediaUrl(existingReceiptUrl) ? (
                      <Image
                        source={{ uri: resolveMediaUrl(existingReceiptUrl) }}
                        style={styles.receiptPreviewImage}
                        contentFit="cover"
                        cachePolicy="disk"
                      />
                    ) : (
                      <View style={[styles.pdfPreviewIcon, { backgroundColor: `${colors.primary}15` }]}>
                        <Paperclip size={20} color={colors.primary} />
                      </View>
                    )}
                    <View style={styles.receiptPreviewInfo}>
                      <Text style={[styles.receiptFileName, { color: colors.textPrimary }]} numberOfLines={1}>
                        Attached Receipt
                      </Text>
                      <TouchableOpacity
                        onPress={() => {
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
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <Text style={[styles.removeReceiptText, { color: colors.danger }]}>Remove</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={[styles.uploadBox, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}
                    onPress={handlePickReceipt}
                  >
                    {!canUploadReceipt ? (
                      <View style={[styles.proBadge, { borderColor: colors.warning }]}>
                        <Lock size={12} color={colors.warning} />
                        <Text style={[styles.proBadgeText, { color: colors.warning }]}>Pro Feature</Text>
                      </View>
                    ) : (
                      <Camera size={20} color={colors.textMuted} />
                    )}
                    <Text style={[styles.uploadText, { color: colors.textPrimary }]}>
                      {!canUploadReceipt ? 'Upgrade to Pro to Attach Receipts' : 'Attach Photo / Receipt'}
                    </Text>
                    <Text style={[styles.uploadSubtext, { color: colors.textMuted }]}>
                      {!canUploadReceipt ? 'Receipt uploads available on Pro plan' : 'JPG, PNG up to 10MB'}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* Is Recurring Switch */}
              <View style={[styles.switchRow, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
                <View style={styles.switchInfo}>
                  <Text style={[styles.switchTitle, { color: colors.textPrimary }]}>Recurring Transaction</Text>
                  <Text style={[styles.switchSubtitle, { color: colors.textMuted }]}>
                    Flag this transaction as part of a recurring schedule
                  </Text>
                </View>
                <Switch
                  value={isRecurring}
                  onValueChange={setIsRecurring}
                  trackColor={{ false: colors.borderSubtle, true: colors.primary }}
                  thumbColor={colors.white}
                />
              </View>
            </View>
          )}
        </ScrollView>

        {/* Sticky Bottom Action Bar */}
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
            title={
              isEdit
                ? 'Update Transaction'
                : type === 'expense'
                ? 'Record Expense'
                : type === 'income'
                ? 'Record Income'
                : 'Record Transfer'
            }
            onPress={handleSubmit}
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

        {/* Shared Picker Modal */}
        <Modal
          transparent
          visible={activePicker !== null}
          animationType="fade"
          onRequestClose={() => setActivePicker(null)}
        >
          <Pressable style={styles.modalOverlay} onPress={() => setActivePicker(null)}>
            <Card style={[styles.pickerModalCard, { backgroundColor: colors.surfaceElevated, borderColor: colors.borderSubtle }]}>
              <View style={[styles.pickerModalHeader, { borderBottomColor: colors.borderSubtle }]}>
                <Text style={[styles.pickerModalTitle, { color: colors.textPrimary }]}>
                  {activePicker === 'account'
                    ? 'Select Account'
                    : activePicker === 'toAccount'
                    ? 'Select Destination Account'
                    : 'Select Category'}
                </Text>
                <TouchableOpacity
                  onPress={() => setActivePicker(null)}
                  hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                  accessibilityRole="button"
                  accessibilityLabel="Close picker"
                >
                  <X size={20} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>

              <ScrollView style={{ maxHeight: 320 }}>
                {activePicker === 'category' ? (
                  isCategoriesLoading ? (
                    <View style={styles.pickerEmptyBox}>
                      <ActivityIndicator size="small" color={colors.primary} />
                      <Text style={[styles.pickerEmptyText, { color: colors.textMuted }]}>Loading categories...</Text>
                    </View>
                  ) : filteredCategories.length === 0 ? (
                    <View style={styles.pickerEmptyBox}>
                      <Text style={[styles.pickerEmptyTitle, { color: colors.textPrimary }]}>
                        No {type} categories found
                      </Text>
                      <Text style={[styles.pickerEmptyText, { color: colors.textMuted }]}>
                        {categories.length === 0
                          ? 'No categories synced yet. Create one with + New.'
                          : `No categories match "${type}". Try another type or create one with + New.`}
                      </Text>
                    </View>
                  ) : (
                    filteredCategories.map((cat) => {
                      const isSelected = selectedCategoryId === cat.id;
                      return (
                        <TouchableOpacity
                          key={`picker-cat-${cat.id}`}
                          style={[
                            styles.pickerItem,
                            { borderBottomColor: colors.borderSubtle },
                            isSelected && { backgroundColor: `${colors.primary}15` },
                          ]}
                          onPress={() => {
                            setSelectedCategoryId(cat.id || '');
                            setActivePicker(null);
                          }}
                        >
                          <View style={styles.pickerItemLeft}>
                            <View
                              style={[
                                styles.dropdownIconBox,
                                {
                                  backgroundColor: isSelected ? `${colors.primary}25` : `${colors.borderSubtle}60`,
                                  borderColor: isSelected ? colors.primary : colors.borderSubtle,
                                },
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
                                {cat.name}
                              </Text>
                              <Text style={[styles.pickerItemSubtext, { color: colors.textMuted }]}>
                                {cat.type ? cat.type.toUpperCase() : type.toUpperCase()}
                              </Text>
                            </View>
                          </View>
                          {isSelected && <Check size={18} color={colors.primary} />}
                        </TouchableOpacity>
                      );
                    })
                  )
                ) : (
                  (activePicker === 'toAccount'
                    ? accounts.filter((acc) => !selectedAccountId || acc.id !== selectedAccountId)
                    : accounts
                  ).map((acc) => {
                    const isSelected =
                      activePicker === 'toAccount'
                        ? acc.id === selectedToAccountId
                        : selectedAccountId === acc.id;
                    return (
                      <TouchableOpacity
                        key={`picker-acc-${acc.id}`}
                        style={[
                          styles.pickerItem,
                          { borderBottomColor: colors.borderSubtle },
                          isSelected && { backgroundColor: `${colors.primary}15` },
                        ]}
                        onPress={() => {
                          if (activePicker === 'toAccount') {
                            setSelectedToAccountId(acc.id || '');
                          } else {
                            setSelectedAccountId(acc.id || '');
                            if (acc.id === selectedToAccountId) {
                              const other = accounts.find((a) => a.id !== acc.id);
                              setSelectedToAccountId(other?.id || '');
                            }
                          }
                          setActivePicker(null);
                        }}
                      >
                        <View style={styles.pickerItemLeft}>
                          <View
                            style={[
                              styles.dropdownIconBox,
                              {
                                backgroundColor: isSelected ? `${colors.primary}25` : `${colors.borderSubtle}60`,
                                borderColor: isSelected ? colors.primary : colors.borderSubtle,
                              },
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
                            <Text style={[styles.pickerItemSubtext, { color: colors.textMuted }]}>
                              {accountSubtext(acc)}
                            </Text>
                          </View>
                        </View>
                        {isSelected && <Check size={18} color={colors.primary} />}
                      </TouchableOpacity>
                    );
                  })
                )}
              </ScrollView>
            </Card>
          </Pressable>
        </Modal>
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
  inputLabel: {
    ...typography.body.sm,
    marginBottom: 8,
    marginTop: 4,
    fontWeight: '500',
  },
  dropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 16,
  },
  dropdownLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  dropdownIconBox: {
    width: 34,
    height: 34,
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dropdownAccountName: {
    ...typography.heading.sm,
    fontSize: 14,
  },
  dropdownSubtext: {
    ...typography.body.xs,
    marginTop: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  pickerModalCard: {
    width: '100%',
    maxWidth: 420,
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
  },
  pickerModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
  },
  pickerModalTitle: {
    ...typography.heading.sm,
  },
  pickerEmptyBox: {
    paddingVertical: 24,
    paddingHorizontal: 12,
    alignItems: 'center',
    gap: 6,
  },
  pickerEmptyTitle: {
    ...typography.heading.sm,
  },
  pickerEmptyText: {
    ...typography.body.sm,
    textAlign: 'center',
  },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderBottomWidth: 1,
  },
  pickerItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  pickerItemName: {
    ...typography.body.md,
    fontWeight: '600',
  },
  pickerItemSubtext: {
    ...typography.body.xs,
    marginTop: 1,
  },
  categoryHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  newCategoryToggle: {
    ...typography.body.sm,
    fontWeight: '600',
  },
  newCategoryBox: {
    marginTop: 4,
    marginBottom: 16,
    gap: 10,
  },
  newCategoryActions: {
    gap: 10,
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
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 16,
  },
  switchInfo: {
    flex: 1,
    paddingRight: 12,
  },
  switchTitle: {
    ...typography.body.md,
    fontWeight: '600',
  },
  switchSubtitle: {
    ...typography.body.xs,
    marginTop: 2,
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
  receiptSection: {
    marginBottom: 16,
  },
  receiptSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  receiptSectionTitle: {
    ...typography.body.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    fontWeight: '600',
  },
  receiptPreviewBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 10,
    borderWidth: 1,
    borderRadius: 8,
  },
  receiptPreviewImage: {
    width: 48,
    height: 48,
    borderRadius: 6,
  },
  pdfPreviewIcon: {
    width: 48,
    height: 48,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  receiptPreviewInfo: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  receiptFileName: {
    ...typography.body.sm,
    flex: 1,
    marginRight: 8,
  },
  removeReceiptText: {
    ...typography.body.xs,
    fontWeight: '700',
  },
  uploadBox: {
    paddingVertical: 18,
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  uploadText: {
    ...typography.body.sm,
    fontWeight: '600',
    marginTop: 6,
  },
  uploadSubtext: {
    ...typography.body.xs,
    marginTop: 2,
  },
  proBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderWidth: 1,
    borderRadius: 4,
    marginBottom: 4,
  },
  proBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
});
