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
  Alert,
  Switch,
  Image,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X, ArrowDownLeft, ArrowUpRight, ArrowLeftRight, Trash2, AlertCircle, ChevronDown, ChevronUp, Paperclip, Camera, Lock, FileText, Wallet, Check } from 'lucide-react-native';
import { promptReceiptPicker, appendReceiptToFormData } from '../../src/utils/receiptPicker';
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
import { Input } from '../../src/components/ui/Input';
import { Card } from '../../src/components/ui/Card';
import { DatePicker } from '../../src/components/ui/DatePicker';
import { Button } from '../../src/components/ui/Button';
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { colors } from '../../src/theme/colors';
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

  // Pick up photos captured in the in-app camera (returns via store so the
  // form state survives the round-trip).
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

    // Backend StoreTransactionRequest: amount min:0.01 — garbage must fail
    // here with a clear message, not coerce to 0 or NaN.
    const amountErr = validateAmountText(amount, { label: 'Amount' });
    if (amountErr) {
      setGeneralError(amountErr);
      return;
    }
    const parsedAmount = parseValidatedAmount(amount);

    if (accounts.length === 0) {
      Alert.alert(
        'No Account Found',
        'You need to create at least one account (e.g. Bank, Cash, or Wallet) before recording transactions.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Create Account Now', onPress: () => router.push('/modal/account-form') },
        ]
      );
      return;
    }

    const accountId = selectedAccountId;
    if (!accountId) {
      setGeneralError('Please select an account.');
      return;
    }

    const catId = selectedCategoryId || undefined;
    const selectedCategory = categories.find((c) => c.id === catId);
    const selectedToAccount = accounts.find((a) => a.id === selectedToAccountId);

    const defaultTitle = type === 'transfer'
      ? (selectedToAccount ? `Transfer to ${selectedToAccount.name}` : 'Transfer')
      : (selectedCategory?.name || (type === 'income' ? 'Income' : 'Expense'));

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
          title: receiptFile ? 'SAVED OFFLINE — RECEIPT QUEUED' : 'SAVED OFFLINE',
          message: 'Will sync automatically when you are back online.',
        });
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
      confirmText: 'DELETE',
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
    <ModalSheet style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}
        style={{ flex: 1 }}
      >
        <View style={styles.header}>
          <Text style={styles.title}>{isEdit ? 'Edit Transaction' : 'New Transaction'}</Text>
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
          <View style={styles.errorBanner}>
            <AlertCircle size={16} color={colors.danger} />
            <Text style={styles.errorBannerText}>{generalError}</Text>
          </View>
        ) : null}

        {/* Type Toggle */}
        <View style={styles.typeSelector}>
          <TouchableOpacity
            style={[styles.typeButton, type === 'expense' ? styles.typeButtonExpense : null]}
            onPress={() => setType('expense')}
            activeOpacity={0.8}
          >
            <ArrowUpRight size={14} color={type === 'expense' ? colors.expense : colors.textMuted} />
            <Text style={[styles.typeText, type === 'expense' ? styles.typeTextExpenseActive : null]}>
              Expense
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.typeButton, type === 'income' ? styles.typeButtonIncome : null]}
            onPress={() => setType('income')}
            activeOpacity={0.8}
          >
            <ArrowDownLeft size={14} color={type === 'income' ? colors.income : colors.textMuted} />
            <Text style={[styles.typeText, type === 'income' ? styles.typeTextIncomeActive : null]}>
              Income
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.typeButton, type === 'transfer' ? styles.typeButtonTransfer : null]}
            onPress={() => setType('transfer')}
            activeOpacity={0.8}
          >
            <ArrowLeftRight size={14} color={type === 'transfer' ? colors.secondary : colors.textMuted} />
            <Text style={[styles.typeText, type === 'transfer' ? styles.typeTextTransferActive : null]}>
              Transfer
            </Text>
          </TouchableOpacity>
        </View>

        {/* Big Amount Input */}
        <Text style={styles.inputLabel}>Amount ({currency})</Text>
        <View style={styles.amountContainer}>
          <Text
            style={[
              styles.currencyPrefix,
              { color: type === 'expense' ? colors.expense : type === 'income' ? colors.income : colors.secondary },
            ]}
          >
            {type === 'expense' ? '-' : type === 'income' ? '+' : '⇄'}
          </Text>
          <Input
            placeholder="0.00"
            keyboardType="decimal-pad"
            value={amount}
            onChangeText={setAmount}
            containerStyle={{ flex: 1, marginBottom: 0 }}
            style={styles.amountInput}
            autoFocus={!isEdit}
          />
        </View>

        {/* Account Selector Pills */}
        <Text style={styles.inputLabel}>{type === 'transfer' ? 'From Account' : 'Account'}</Text>
        {accounts.length === 0 ? (
          <View style={styles.noAccountBox}>
            <View style={styles.noAccountHeader}>
              <AlertCircle size={15} color={colors.warning} />
              <Text style={styles.noAccountTitle}>No Financial Accounts Found</Text>
            </View>
            <Text style={styles.noAccountSubtext}>
              You need at least one account (e.g. Bank Account, Cash, Mobile Wallet) to record transactions.
            </Text>
            <TouchableOpacity
              style={styles.createAccountBtn}
              onPress={() => router.push('/modal/account-form')}
              activeOpacity={0.8}
            >
              <Text style={styles.createAccountBtnText}>+ CREATE YOUR FIRST ACCOUNT</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity
            style={styles.dropdownTrigger}
            onPress={() => setActivePicker('account')}
            activeOpacity={0.8}
          >
            <View style={styles.dropdownLeft}>
              <View style={[styles.dropdownIconBox, { backgroundColor: `${colors.primary}20` }]}>
                <Wallet size={16} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.dropdownAccountName} numberOfLines={1}>
                  {selectedAccount?.name || 'Select Account'}
                </Text>
                <Text style={styles.dropdownSubtext}>
                  {selectedAccount ? accountSubtext(selectedAccount) : 'ACCOUNT • TAP TO SELECT'}
                </Text>
              </View>
            </View>
            <ChevronDown size={18} color={colors.primary} />
          </TouchableOpacity>
        )}


        {/* Destination Account selector for Transfer */}
        {type === 'transfer' && (
          <>
            <Text style={styles.inputLabel}>To Account (Destination)</Text>
            <TouchableOpacity
              style={styles.dropdownTrigger}
              onPress={() => setActivePicker('toAccount')}
              activeOpacity={0.8}
            >
              <View style={styles.dropdownLeft}>
                <View style={[styles.dropdownIconBox, { backgroundColor: `${colors.secondary}20` }]}>
                  <Wallet size={16} color={colors.secondary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.dropdownAccountName} numberOfLines={1}>
                    {selectedToAccount?.name || 'Select Destination Account'}
                  </Text>
                  <Text style={styles.dropdownSubtext}>
                    {selectedToAccount ? accountSubtext(selectedToAccount) : 'DESTINATION • TAP TO SELECT'}
                  </Text>
                </View>
              </View>
              <ChevronDown size={18} color={colors.secondary} />
            </TouchableOpacity>
          </>
        )}

        {/* Category Selector Pills (only for expense/income) */}
        {type !== 'transfer' && (
          <>
            <View style={styles.categoryHeaderRow}>
              <Text style={styles.inputLabel}>Category</Text>
              <TouchableOpacity onPress={() => setShowNewCategory((v) => !v)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Text style={styles.newCategoryToggle}>+ NEW</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              style={styles.dropdownTrigger}
              onPress={() => setActivePicker('category')}
              activeOpacity={0.8}
            >
              <View style={styles.dropdownLeft}>
                <View style={[styles.dropdownIconBox, { backgroundColor: `${colors.primary}20` }]}>
                  <Wallet size={16} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.dropdownAccountName} numberOfLines={1}>
                    {selectedCategory?.name || 'Select Category'}
                  </Text>
                  <Text style={styles.dropdownSubtext}>
                    {type === 'expense' ? 'EXPENSE' : 'INCOME'} • Tap to change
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
                    title="SAVE CATEGORY"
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
                  <Button title="CANCEL" variant="outline" onPress={() => {
                    setShowNewCategory(false);
                    setNewCategoryName('');
                  }} />
                </View>
              </View>
            )}
          </>
        )}

        {/* Quick Description Input */}
        <Input
          label="Description / Merchant"
          placeholder="e.g. Starburst Supermarket, Uber, Rent"
          value={description}
          onChangeText={setDescription}
          maxLength={500}
        />

        {/* Expandable Optional Details Toggle */}
        <TouchableOpacity
          style={styles.moreDetailsToggle}
          onPress={() => setShowMoreDetails(!showMoreDetails)}
          activeOpacity={0.7}
        >
          {showMoreDetails ? <ChevronUp size={14} color={colors.primary} /> : <ChevronDown size={14} color={colors.primary} />}
          <Text style={styles.moreDetailsText}>
            {showMoreDetails ? 'HIDE OPTIONAL DETAILS' : '+ MORE DETAILS (DATE, NOTES, TAGS)'}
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
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: -8, marginBottom: 12 }}>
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
                      style={{
                        paddingHorizontal: 10,
                        paddingVertical: 4,
                        borderRadius: 2,
                        borderWidth: 1,
                        borderColor: isSelected ? colors.primary : colors.border,
                        backgroundColor: isSelected ? `${colors.primary}20` : colors.surface,
                      }}
                    >
                      <Text style={{ fontSize: 11, color: isSelected ? colors.primary : colors.textMuted, fontFamily: 'SpaceMono-Regular' }}>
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
                <Text style={styles.receiptSectionTitle}>ATTACH RECEIPT / INVOICE</Text>
              </View>

              {receiptFile ? (
                <View style={styles.receiptPreviewBox}>
                  <Image source={{ uri: receiptFile.uri }} style={styles.receiptPreviewImage} resizeMode="cover" />
                  <View style={styles.receiptPreviewInfo}>
                    <Text style={styles.receiptFileName} numberOfLines={1}>{receiptFile.filename}</Text>
                    <TouchableOpacity onPress={() => setReceiptFile(null)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                      <Text style={styles.removeReceiptText}>REMOVE</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : existingReceiptUrl ? (
                <View style={styles.receiptPreviewBox}>
                  {existingReceiptUrl.toLowerCase().endsWith('.pdf') ? (
                    <View style={styles.pdfPreviewIcon}>
                      <FileText size={20} color={colors.primary} />
                    </View>
                  ) : resolveMediaUrl(existingReceiptUrl) ? (
                    <Image
                      source={{ uri: resolveMediaUrl(existingReceiptUrl) }}
                      style={styles.receiptPreviewImage}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={styles.pdfPreviewIcon}>
                      <Paperclip size={20} color={colors.primary} />
                    </View>
                  )}
                  <View style={styles.receiptPreviewInfo}>
                    <Text style={styles.receiptFileName} numberOfLines={1}>Attached Receipt</Text>
                    <TouchableOpacity
                      onPress={() => {
                        useToastStore.getState().showConfirm({
                          title: 'Remove Receipt',
                          message: 'Are you sure you want to remove this attached receipt?',
                          confirmText: 'REMOVE',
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
                      <Text style={styles.removeReceiptText}>Remove</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <TouchableOpacity
                  style={styles.uploadBox}
                  onPress={handlePickReceipt}
                >
                  {!canUploadReceipt ? (
                    <View style={styles.proBadge}>
                      <Lock size={12} color={colors.warning} />
                      <Text style={styles.proBadgeText}>Pro Feature</Text>
                    </View>
                  ) : (
                    <Camera size={20} color={colors.textMuted} />
                  )}
                  <Text style={styles.uploadText}>
                    {!canUploadReceipt ? 'Upgrade to Pro to Attach Receipts' : 'Attach Photo / Receipt'}
                  </Text>
                  <Text style={styles.uploadSubtext}>
                    {!canUploadReceipt ? 'Receipt uploads available on Pro plan' : 'JPG, PNG up to 10MB'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Is Recurring Switch */}
            <View style={styles.switchRow}>
              <View style={styles.switchInfo}>
                <Text style={styles.switchTitle}>Recurring Transaction</Text>
                <Text style={styles.switchSubtitle}>Flag this transaction as part of a recurring schedule</Text>
              </View>
              <Switch
                value={isRecurring}
                onValueChange={setIsRecurring}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor={colors.white}
              />
            </View>
          </View>
        )}
      </ScrollView>

      {/* Sticky Bottom Action Bar — ALWAYS 100% VISIBLE WITHOUT SCROLLING */}
      <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom + 8, 14) }]}>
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
            style={[styles.deleteBtn, isPending && { opacity: 0.5 }]}
            onPress={handleDelete}
            disabled={isPending}
          >
            <Trash2 size={14} color={colors.danger} />
            <Text style={styles.deleteBtnText}>Delete Transaction</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Shared Picker Modal (same pattern as transfer screen) */}
      <Modal
        transparent
        visible={activePicker !== null}
        animationType="fade"
        onRequestClose={() => setActivePicker(null)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => setActivePicker(null)}
        >
          <Card style={styles.pickerModalCard}>
            <View style={styles.pickerModalHeader}>
              <Text style={styles.pickerModalTitle}>
                {activePicker === 'account'
                  ? 'SELECT ACCOUNT'
                  : activePicker === 'toAccount'
                  ? 'SELECT DESTINATION ACCOUNT'
                  : 'SELECT CATEGORY'}
              </Text>
              <TouchableOpacity onPress={() => setActivePicker(null)}>
                <X size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 320 }}>
              {activePicker === 'category' ? (
                isCategoriesLoading ? (
                  <View style={styles.pickerEmptyBox}>
                    <ActivityIndicator size="small" color={colors.primary} />
                    <Text style={styles.pickerEmptyText}>Loading categories...</Text>
                  </View>
                ) : filteredCategories.length === 0 ? (
                  <View style={styles.pickerEmptyBox}>
                    <Text style={styles.pickerEmptyTitle}>No {type} categories found</Text>
                    <Text style={styles.pickerEmptyText}>
                      {categories.length === 0
                        ? 'No categories synced yet. Pull to refresh or create one with + NEW.'
                        : `No categories match "${type}". Try another type or create one with + NEW.`}
                    </Text>
                  </View>
                ) : (
                  filteredCategories.map((cat) => {
                    const isSelected = selectedCategoryId === cat.id;
                    return (
                      <TouchableOpacity
                        key={`picker-cat-${cat.id}`}
                        style={[styles.pickerItem, isSelected && styles.pickerItemSelected]}
                        onPress={() => {
                          setSelectedCategoryId(cat.id || '');
                          setActivePicker(null);
                        }}
                      >
                        <View style={styles.pickerItemLeft}>
                          <View style={[styles.dropdownIconBox, { backgroundColor: isSelected ? `${colors.primary}30` : `${colors.border}40` }]}>
                            <Wallet size={16} color={isSelected ? colors.primary : colors.textMuted} />
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.pickerItemName, isSelected && styles.pickerItemNameSelected]}>
                              {cat.name}
                            </Text>
                            <Text style={styles.pickerItemSubtext}>
                              {(cat.type || type).toUpperCase()}
                            </Text>
                          </View>
                        </View>
                        {isSelected && <Check size={18} color={colors.primary} />}
                      </TouchableOpacity>
                    );
                  })
                )
              ) : (activePicker === 'toAccount'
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
                        style={[styles.pickerItem, isSelected && styles.pickerItemSelected]}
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
                          <View style={[styles.dropdownIconBox, { backgroundColor: isSelected ? `${colors.primary}30` : `${colors.border}40` }]}>
                            <Wallet size={16} color={isSelected ? colors.primary : colors.textMuted} />
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.pickerItemName, isSelected && styles.pickerItemNameSelected]}>
                              {acc.name}
                            </Text>
                            <Text style={styles.pickerItemSubtext}>
                              {accountSubtext(acc)}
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
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  title: {
    ...typography.display.md,
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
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
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.surface,
  },
  typeButtonExpense: {
    backgroundColor: 'rgba(244, 63, 94, 0.12)',
    borderColor: 'rgba(244, 63, 94, 0.35)',
  },
  typeButtonIncome: {
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    borderColor: 'rgba(16, 185, 129, 0.35)',
  },
  typeButtonTransfer: {
    backgroundColor: 'rgba(56, 189, 248, 0.12)',
    borderColor: 'rgba(56, 189, 248, 0.35)',
  },
  typeText: {
    ...typography.body.sm,
    fontSize: 12,
    color: colors.textMuted,
    fontWeight: '500',
  },
  typeTextExpenseActive: {
    color: colors.expense,
    fontWeight: '600',
  },
  typeTextIncomeActive: {
    color: colors.income,
    fontWeight: '600',
  },
  typeTextTransferActive: {
    color: colors.secondary,
    fontWeight: '600',
  },
  amountContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  currencyPrefix: {
    ...typography.tabular.lg,
    fontSize: 24,
    fontWeight: '700',
  },
  amountInput: {
    ...typography.tabular.lg,
    height: 48,
    fontSize: 24,
  },
  inputLabel: {
    ...typography.body.sm,
    fontSize: 12,
    color: colors.textMuted,
    marginBottom: 8,
    marginTop: 4,
    fontWeight: '500',
  },
  pillRow: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 4,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    marginRight: 8,
  },
  pillActive: {
    backgroundColor: colors.surfaceElevated,
    borderColor: colors.borderStrong,
  },
  pillText: {
    ...typography.body.sm,
    fontSize: 11,
    color: colors.textMuted,
  },
  pillTextActive: {
    color: colors.textPrimary,
    fontWeight: '600',
  },
  dropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 6,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    marginBottom: 16,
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
    borderWidth: 1,
    borderColor: colors.borderSubtle,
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
  pickerEmptyBox: {
    paddingVertical: 24,
    paddingHorizontal: 12,
    alignItems: 'center',
    gap: 6,
  },
  pickerEmptyTitle: {
    ...typography.monoPrimary.label,
    fontSize: 11,
    color: colors.textPrimary,
  },
  pickerEmptyText: {
    ...typography.body.sm,
    fontSize: 12,
    color: colors.textMuted,
    textAlign: 'center',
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
  categoryHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  newCategoryToggle: {
    ...typography.monoPrimary.label,
    fontSize: 11,
    color: colors.primary,
    fontWeight: '700',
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
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 2,
    marginTop: 4,
    marginBottom: 14,
  },
  moreDetailsText: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.primary,
  },
  moreDetailsContainer: {
    marginTop: 4,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    backgroundColor: colors.surface,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: colors.border,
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
  bottomBar: {
    paddingHorizontal: 20,
    paddingTop: 12,
    backgroundColor: colors.background,
    borderTopWidth: 2,
    borderTopColor: colors.border,
    gap: 8,
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: `${colors.danger}60`,
    backgroundColor: `${colors.danger}15`,
  },
  deleteBtnText: {
    fontFamily: typography.sans,
    fontSize: 12,
    color: colors.danger,
    fontWeight: '600',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: `${colors.danger}15`,
    borderWidth: 1,
    borderColor: `${colors.danger}40`,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 2,
    marginBottom: 16,
  },
  errorBannerText: {
    flex: 1,
    ...typography.body.sm,
    color: colors.danger,
  },
  accountPickerItemActive: {
    borderColor: colors.primary,
    backgroundColor: `${colors.primary}15`,
  },
  accountPickerText: {
    ...typography.monoPrimary.label,
    fontSize: 11,
    color: colors.textSecondary,
  },
  accountPickerTextActive: {
    color: colors.primary,
    fontWeight: '700',
  },
  accountPickerSubtext: {
    ...typography.monoPrimary.tiny,
    fontSize: 9,
    color: colors.textMuted,
    marginTop: 2,
  },
  createAccountLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    backgroundColor: colors.primary,
    borderRadius: 2,
    marginTop: 8,
    borderWidth: 1.5,
    borderColor: colors.primaryDark,
  },
  createAccountLinkIcon: {
    fontWeight: '600',
  },
  createAccountLinkText: {
    ...typography.monoPrimary.label,
    fontSize: 11,
    color: colors.textInverse,
  },
  noAccountBox: {
    backgroundColor: `${colors.warning}15`,
    borderWidth: 1,
    borderColor: `${colors.warning}50`,
    padding: 14,
    borderRadius: 2,
    marginBottom: 16,
  },
  noAccountHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  noAccountTitle: {
    ...typography.monoPrimary.label,
    fontSize: 11,
    color: colors.warning,
    fontWeight: '700',
  },
  noAccountSubtext: {
    ...typography.body.sm,
    fontSize: 12,
    color: colors.textMuted,
    marginBottom: 10,
    lineHeight: 16,
  },
  createAccountBtn: {
    backgroundColor: colors.primary,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 2,
    alignItems: 'center',
  },
  createAccountBtnText: {
    ...typography.monoPrimary.label,
    fontSize: 11,
    color: colors.textInverse,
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
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.textMuted,
  },
  receiptPreviewBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 10,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    borderRadius: 2,
  },
  receiptPreviewImage: {
    width: 48,
    height: 48,
    borderRadius: 2,
    backgroundColor: colors.background,
  },
  pdfPreviewIcon: {
    width: 48,
    height: 48,
    borderRadius: 2,
    backgroundColor: `${colors.primary}15`,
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
    ...typography.monoPrimary.sm,
    fontSize: 11,
    color: colors.textPrimary,
    flex: 1,
    marginRight: 8,
  },
  removeReceiptText: {
    ...typography.monoPrimary.tiny,
    fontSize: 10,
    color: colors.danger,
    fontWeight: '700',
  },
  uploadBox: {
    paddingVertical: 18,
    alignItems: 'center',
    borderRadius: 2,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
  },
  uploadText: {
    ...typography.heading.sm,
    fontSize: 12,
    color: colors.textPrimary,
    marginTop: 6,
  },
  uploadSubtext: {
    ...typography.body.sm,
    fontSize: 10,
    color: colors.textMuted,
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
    borderColor: colors.warning,
    borderRadius: 2,
    marginBottom: 4,
  },
  proBadgeText: {
    ...typography.monoPrimary.tiny,
    color: colors.warning,
    fontSize: 10,
    fontWeight: '700',
  },
});
