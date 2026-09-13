import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Image,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { X, Trash2, Camera, Paperclip, ArrowDownLeft, ArrowUpRight, Repeat, Calendar, CreditCard, Tag, AlertCircle, Lock } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { useAuthStore } from '../../src/store/authStore';
import { useEntitlements } from '../../src/hooks/useEntitlements';
import { useTransaction, useDeleteTransaction, useUploadReceipt, useDeleteReceipt } from '../../src/api/hooks/useTransactions';
import { Card } from '../../src/components/ui/Card';
import { Button } from '../../src/components/ui/Button';
import { colors } from '../../src/theme/colors';
import { typography } from '../../src/theme/typography';
import { formatCurrency } from '../../src/utils/currency';
import { formatDate } from '../../src/utils/dates';
import { resolveMediaUrl } from '../../src/utils/imageUrl';

export default function TransactionDetailModal() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { hasFeature } = useEntitlements();
  const canUploadReceipt = hasFeature('receipt_upload');

  const [receiptError, setReceiptError] = useState<string | null>(null);

  const { data: transaction, isLoading } = useTransaction(id);
  const deleteTxMutation = useDeleteTransaction();
  const uploadReceiptMutation = useUploadReceipt();
  const deleteReceiptMutation = useDeleteReceipt();

  const isPending =
    deleteTxMutation.isPending ||
    uploadReceiptMutation.isPending ||
    deleteReceiptMutation.isPending;

  if (isLoading || !transaction) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const isIncome = transaction.type === 'income' || (transaction as any).type === 'credit';
  const isExpense = transaction.type === 'expense' || (transaction as any).type === 'debit';
  const amountColor = isIncome ? colors.income : isExpense ? colors.expense : colors.transfer;
  const prefix = isIncome ? '+' : isExpense ? '-' : '';

  const handlePickReceipt = async () => {
    if (!id) return;
    setReceiptError(null);

    if (!canUploadReceipt) {
      const msg = 'Receipt and invoice attachment is a Pro tier feature. Please upgrade your subscription.';
      setReceiptError(msg);
      Alert.alert('Pro Feature Required', msg);
      return;
    }

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        uploadReceiptMutation.mutate(
          {
            transactionId: id,
            fileUri: asset.uri,
            filename: asset.fileName || 'receipt.jpg',
            mimeType: asset.mimeType || 'image/jpeg',
          },
          {
            onSuccess: () => {
              setReceiptError(null);
            },
            onError: (err: any) => {
              const msg = err.message || 'Could not upload receipt image.';
              setReceiptError(msg);
              Alert.alert('Upload Failed', msg);
            },
          }
        );
      }
    } catch (e: any) {
      const msg = e.message || 'Could not access photo library.';
      setReceiptError(msg);
      Alert.alert('Error', msg);
    }
  };

  const handleDeleteReceipt = () => {
    if (!id) return;
    Alert.alert('Remove Receipt', 'Are you sure you want to remove this attached receipt?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => {
          deleteReceiptMutation.mutate(id, {
            onError: (err: any) => Alert.alert('Error', err.message || 'Failed to remove receipt.'),
          });
        },
      },
    ]);
  };

  const handleDeleteTransaction = () => {
    if (!id) return;
    Alert.alert(
      'Delete Transaction',
      'Are you sure you want to delete this transaction? Account balances will be recalculated.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            deleteTxMutation.mutate(id, {
              onSuccess: () => router.back(),
              onError: (err: any) => Alert.alert('Error', err.message || 'Failed to delete transaction.'),
            });
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.handle} />
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Transaction Details</Text>
        <TouchableOpacity onPress={() => router.back()} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <X size={22} color={colors.textMuted} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Amount & Type Banner */}
        <Card style={styles.amountCard}>
          <View style={[styles.typeIconBox, { backgroundColor: `${amountColor}15` }]}>
            {isIncome ? (
              <ArrowDownLeft size={28} color={colors.income} />
            ) : isExpense ? (
              <ArrowUpRight size={28} color={colors.expense} />
            ) : (
              <Repeat size={28} color={colors.transfer} />
            )}
          </View>
          <Text style={[styles.amountText, { color: amountColor }]}>
            {prefix}{formatCurrency(transaction.amount || 0, transaction.currency || 'BDT')}
          </Text>
          <Text style={styles.descriptionText}>
            {transaction.description || transaction.category?.name || 'Transaction'}
          </Text>
          <View style={styles.typeBadge}>
            <Text style={styles.typeBadgeText}>{(transaction.type || 'expense').toUpperCase()}</Text>
          </View>
        </Card>

        {/* Details Grid */}
        <Card style={styles.detailsCard}>
          <View style={styles.detailRow}>
            <View style={styles.detailLabelRow}>
              <Calendar size={16} color={colors.textMuted} />
              <Text style={styles.detailLabel}>Date</Text>
            </View>
            <Text style={styles.detailValue}>{formatDate(transaction.transaction_date || '')}</Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.detailRow}>
            <View style={styles.detailLabelRow}>
              <CreditCard size={16} color={colors.textMuted} />
              <Text style={styles.detailLabel}>Account</Text>
            </View>
            <Text style={styles.detailValue}>{transaction.account?.name || 'Unassigned'}</Text>
          </View>

          {transaction.category && (
            <>
              <View style={styles.divider} />
              <View style={styles.detailRow}>
                <View style={styles.detailLabelRow}>
                  <Tag size={16} color={colors.textMuted} />
                  <Text style={styles.detailLabel}>Category</Text>
                </View>
                <Text style={styles.detailValue}>{transaction.category.name}</Text>
              </View>
            </>
          )}

          {transaction.tags && transaction.tags.length > 0 && (
            <>
              <View style={styles.divider} />
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Tags</Text>
                <Text style={styles.detailValue}>
                  {transaction.tags.join(', ')}
                </Text>
              </View>
            </>
          )}
        </Card>

        {/* Receipt Attachment Section */}
        <Card style={styles.receiptCard}>
          <View style={styles.receiptHeader}>
            <View style={styles.receiptHeaderLeft}>
              <Paperclip size={18} color={colors.primary} />
              <Text style={styles.receiptTitle}>Receipt / Invoice</Text>
            </View>
            {transaction.receipt_url && (
              <TouchableOpacity onPress={handleDeleteReceipt} disabled={isPending}>
                <Text style={styles.removeReceiptText}>Remove</Text>
              </TouchableOpacity>
            )}
          </View>

          {receiptError ? (
            <View style={styles.errorBanner}>
              <AlertCircle size={16} color={colors.danger} />
              <Text style={styles.errorBannerText}>{receiptError}</Text>
            </View>
          ) : null}

          {transaction.receipt_url ? (
            <View style={styles.imageWrapper}>
              <Image
                source={{ uri: resolveMediaUrl(transaction.receipt_url), cache: 'force-cache' }}
                style={styles.receiptImage}
                resizeMode="cover"
              />
            </View>
          ) : (
            <TouchableOpacity
              style={styles.uploadBox}
              onPress={handlePickReceipt}
              disabled={uploadReceiptMutation.isPending}
            >
              {uploadReceiptMutation.isPending ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <>
                  {!canUploadReceipt ? (
                    <View style={styles.proBadge}>
                      <Lock size={12} color={colors.warning} />
                      <Text style={styles.proBadgeText}>PRO FEATURE</Text>
                    </View>
                  ) : (
                    <Camera size={24} color={colors.textSecondary} />
                  )}
                  <Text style={styles.uploadText}>
                    {!canUploadReceipt ? 'Upgrade to Pro to Attach Receipts' : 'Attach Photo / Receipt'}
                  </Text>
                  <Text style={styles.uploadSubtext}>
                    {!canUploadReceipt ? 'Receipt uploads are available on Pro plan' : 'JPG, PNG up to 10MB'}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          )}
        </Card>

        {/* Delete Transaction Action */}
        <TouchableOpacity
          style={styles.deleteBtn}
          onPress={handleDeleteTransaction}
          disabled={isPending}
        >
          <Trash2 size={18} color={colors.danger} />
          <Text style={styles.deleteBtnText}>Delete Transaction</Text>
        </TouchableOpacity>

        <Button title="Close" variant="outline" onPress={() => router.back()} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 60,
  },
  amountCard: {
    alignItems: 'center',
    paddingVertical: 24,
    marginBottom: 16,
  },
  typeIconBox: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  amountText: {
    fontSize: 30,
    fontWeight: '800',
    marginBottom: 6,
  },
  descriptionText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 10,
    textAlign: 'center',
  },
  typeBadge: {
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.border,
  },
  typeBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.textSecondary,
    letterSpacing: 0.5,
  },
  detailsCard: {
    padding: 16,
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  detailLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailLabel: {
    fontSize: 14,
    color: colors.textMuted,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 4,
  },
  receiptCard: {
    padding: 16,
    marginBottom: 20,
  },
  receiptHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  receiptHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  receiptTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  removeReceiptText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.danger,
  },
  imageWrapper: {
    width: '100%',
    height: 220,
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  receiptImage: {
    width: '100%',
    height: '100%',
  },
  uploadBox: {
    paddingVertical: 28,
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  uploadText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: 8,
  },
  uploadSubtext: {
    fontSize: 12,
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
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: `${colors.danger}40`,
    backgroundColor: `${colors.danger}10`,
    marginBottom: 12,
  },
  deleteBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.danger,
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
    borderRadius: 8,
    marginTop: 10,
    marginBottom: 4,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 13,
    color: colors.danger,
    fontWeight: '600',
  },
});
