import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Image,
  ActivityIndicator,
  Modal,
  SafeAreaView,
  Linking,
} from 'react-native';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import {
  X,
  Camera,
  Paperclip,
  ArrowDownLeft,
  ArrowUpRight,
  Repeat,
  Calendar,
  CreditCard,
  Tag,
  AlertCircle,
  Lock,
  Landmark,
  FileText,
  ExternalLink,
  Maximize2,
  Trash2,
  Edit2,
} from 'lucide-react-native';
import { useReceiptCaptureStore } from '../../src/store/receiptCaptureStore';
import { useEntitlements } from '../../src/hooks/useEntitlements';
import { promptReceiptPicker } from '../../src/utils/receiptPicker';
import {
  useTransaction,
  useDeleteTransaction,
  useUploadReceipt,
  useDeleteReceipt,
} from '../../src/api/hooks/useTransactions';
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { LoadingState, ErrorState } from '../../src/components/ui/QueryState';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../src/theme/colors';
import { typography } from '../../src/theme/typography';
import { useCurrency } from '../../src/hooks/useCurrency';
import { formatDate } from '../../src/utils/dates';
import { resolveMediaUrl } from '../../src/utils/imageUrl';
import { useToastStore } from '../../src/store/toastStore';
import { getErrorMessage } from '../../src/utils/errorMessage';

export default function TransactionDetailModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { format, resolveCurrency } = useCurrency();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { hasFeature } = useEntitlements();
  const canUploadReceipt = hasFeature('receipt_upload');

  const [receiptError, setReceiptError] = useState<string | null>(null);
  const [previewVisible, setPreviewVisible] = useState<boolean>(false);

  const { data: transaction, isLoading, isError, error, refetch } = useTransaction(id);
  const deleteTxMutation = useDeleteTransaction();
  const uploadReceiptMutation = useUploadReceipt();
  const deleteReceiptMutation = useDeleteReceipt();

  const isPending =
    deleteTxMutation.isPending ||
    uploadReceiptMutation.isPending ||
    deleteReceiptMutation.isPending;

  const handleUploadMediaAsset = useCallback(
    (file: { uri: string; filename?: string; mimeType?: string }) => {
      if (!id) return;
      uploadReceiptMutation.mutate(
        {
          transactionId: id,
          fileUri: file.uri,
          filename: file.filename || 'receipt.jpg',
          mimeType: file.mimeType || 'image/jpeg',
        },
        {
          onSuccess: () => setReceiptError(null),
          onError: (err: unknown) => {
            const msg = getErrorMessage(err, 'Could not upload receipt image.');
            setReceiptError(msg);
            Alert.alert('Upload Failed', msg);
          },
        }
      );
    },
    [id, uploadReceiptMutation]
  );

  useFocusEffect(
    useCallback(() => {
      const uri = useReceiptCaptureStore.getState().consumePendingUri();
      if (uri) {
        handleUploadMediaAsset({
          uri,
          filename: uri.split('/').pop() || 'receipt.jpg',
          mimeType: 'image/jpeg',
        });
      }
    }, [handleUploadMediaAsset])
  );

  if (isLoading) {
    return (
      <ModalSheet style={styles.container}>
        <LoadingState message="LOADING TRANSACTION" />
      </ModalSheet>
    );
  }

  if (isError || !transaction) {
    return (
      <ModalSheet style={styles.container}>
        <ErrorState
          message={
            !isError
              ? 'This transaction could not be found. It may have been deleted.'
              : getErrorMessage(error, 'Could not load this transaction.')
          }
          onRetry={() => refetch()}
        />
      </ModalSheet>
    );
  }

  const isIncome = transaction.type === 'credit' || transaction.type === 'income';
  const isExpense = transaction.type === 'debit' || transaction.type === 'expense';
  const amountColor = isIncome ? colors.income : isExpense ? colors.expense : colors.secondary;
  const prefix = isIncome ? '+' : isExpense ? '-' : '';

  const handleEdit = () => {
    if (!id) return;
    router.replace({ pathname: '/modal/add-transaction', params: { id } });
  };

  const handlePickReceipt = () => {
    if (!id) return;
    setReceiptError(null);
    promptReceiptPicker({
      canUploadReceipt,
      onSelect: (file) => handleUploadMediaAsset(file),
      onCameraPress: () => router.push('/modal/camera-capture'),
    });
  };

  const handleDeleteReceipt = () => {
    if (!id) return;
    useToastStore.getState().showConfirm({
      title: 'Remove Receipt',
      message: 'Are you sure you want to remove this attached receipt?',
      confirmText: 'Remove',
      isDestructive: true,
      onConfirm: () => {
        deleteReceiptMutation.mutate(id, {
          onSuccess: () => {
            useToastStore.getState().showToast({
              type: 'success',
              title: 'Receipt Removed',
              message: 'Attached receipt was removed.',
            });
          },
          onError: (err: unknown) =>
            useToastStore.getState().showToast({
              type: 'error',
              title: 'Removal Failed',
              message: getErrorMessage(err, 'Failed to remove receipt.'),
            }),
        });
      },
    });
  };

  const handleDeleteTransaction = () => {
    if (!id) return;
    useToastStore.getState().showConfirm({
      title: 'Delete Transaction',
      message: 'Remove this transaction record? Account balances will be recalculated.',
      confirmText: 'Delete',
      isDestructive: true,
      onConfirm: () => {
        deleteTxMutation.mutate(id, {
          onSuccess: () => {
            useToastStore.getState().showToast({
              type: 'success',
              title: 'Transaction Deleted',
              message: 'Transaction record was removed.',
            });
            router.back();
          },
          onError: (err: unknown) =>
            useToastStore.getState().showToast({
              type: 'error',
              title: 'Delete Failed',
              message: getErrorMessage(err, 'Failed to delete transaction.'),
            }),
        });
      },
    });
  };

  const Icon = isIncome ? ArrowDownLeft : isExpense ? ArrowUpRight : Repeat;

  return (
    <ModalSheet style={styles.container}>
      {/* ── Header ────────────────────────────────────────────────────── */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Transaction Details</Text>
        </View>
        <TouchableOpacity
          onPress={() => router.back()}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          style={styles.closeBtn}
        >
          <X size={20} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom + 20, 32) },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        {/* ── Unboxed Hero Amount Section ─────────────────────────────── */}
        <View style={styles.heroSection}>
          <View style={[styles.typeIconBox, { backgroundColor: `${amountColor}18` }]}>
            <Icon size={24} color={amountColor} />
          </View>

          <Text style={[styles.amountText, { color: amountColor }]}>
            {prefix}{format(transaction.amount || 0, resolveCurrency(transaction.currency || transaction.account?.currency))}
          </Text>

          <Text style={styles.descriptionText} numberOfLines={2}>
            {transaction.description || transaction.category?.name || 'Transaction'}
          </Text>

          <View style={styles.badgeRow}>
            <View style={[styles.typeBadge, { backgroundColor: `${amountColor}18` }]}>
              <Text style={[styles.typeBadgeText, { color: amountColor }]}>
                {isIncome ? 'Income' : isExpense ? 'Expense' : 'Transfer'}
              </Text>
            </View>
            {transaction.category?.name && (
              <View style={styles.categoryBadge}>
                <Text style={styles.categoryBadgeText}>{transaction.category.name}</Text>
              </View>
            )}
          </View>
        </View>

        {/* ── Primary & Danger Action Buttons ─────────────────────────── */}
        <View style={styles.actionRow}>
          <TouchableOpacity
            style={styles.editBtn}
            onPress={handleEdit}
            activeOpacity={0.8}
          >
            <Edit2 size={14} color={colors.brandPrimaryText} />
            <Text style={styles.editBtnText}>Edit Record</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.deleteBtn}
            onPress={handleDeleteTransaction}
            disabled={deleteTxMutation.isPending}
            activeOpacity={0.8}
          >
            {deleteTxMutation.isPending ? (
              <ActivityIndicator size="small" color={colors.danger} />
            ) : (
              <>
                <Trash2 size={14} color={colors.danger} />
                <Text style={styles.deleteBtnText}>Delete</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* ── Details Ledger Card ─────────────────────────────────────── */}
        <View style={styles.detailsCard}>
          <View style={styles.detailRow}>
            <View style={styles.detailLabelRow}>
              <Calendar size={15} color={colors.textMuted} />
              <Text style={styles.detailLabel}>Date</Text>
            </View>
            <Text style={styles.detailValue}>{formatDate(transaction.transaction_date || '')}</Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.detailRow}>
            <View style={styles.detailLabelRow}>
              <Landmark size={15} color={colors.textMuted} />
              <Text style={styles.detailLabel}>{transaction.type === 'transfer' ? 'From Account' : 'Account'}</Text>
            </View>
            <Text style={styles.detailValue}>{transaction.account?.name || 'Unassigned'}</Text>
          </View>

          {transaction.type === 'transfer' && transaction.to_account?.name && (
            <>
              <View style={styles.divider} />
              <View style={styles.detailRow}>
                <View style={styles.detailLabelRow}>
                  <Landmark size={15} color={colors.textMuted} />
                  <Text style={styles.detailLabel}>To Account</Text>
                </View>
                <Text style={styles.detailValue}>{transaction.to_account.name}</Text>
              </View>
            </>
          )}

          {transaction.category && (
            <>
              <View style={styles.divider} />
              <View style={styles.detailRow}>
                <View style={styles.detailLabelRow}>
                  <Tag size={15} color={colors.textMuted} />
                  <Text style={styles.detailLabel}>Category</Text>
                </View>
                <Text style={styles.detailValue}>{transaction.category.name}</Text>
              </View>
            </>
          )}

          {transaction.payee && (
            <>
              <View style={styles.divider} />
              <View style={styles.detailRow}>
                <View style={styles.detailLabelRow}>
                  <CreditCard size={15} color={colors.textMuted} />
                  <Text style={styles.detailLabel}>Payee</Text>
                </View>
                <Text style={styles.detailValue}>{transaction.payee}</Text>
              </View>
            </>
          )}

          {transaction.reference && (
            <>
              <View style={styles.divider} />
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Reference</Text>
                <Text style={styles.detailValueMono} numberOfLines={1} ellipsizeMode="middle">
                  {transaction.reference}
                </Text>
              </View>
            </>
          )}

          {Array.isArray(transaction.tags) && transaction.tags.length > 0 && (
            <>
              <View style={styles.divider} />
              <View style={styles.detailRow}>
                <View style={styles.detailLabelRow}>
                  <Tag size={15} color={colors.textMuted} />
                  <Text style={styles.detailLabel}>Tags</Text>
                </View>
                <View style={styles.tagRow}>
                  {transaction.tags.map((t) => (
                    <Text key={t} style={styles.tagPill}>
                      #{t}
                    </Text>
                  ))}
                </View>
              </View>
            </>
          )}
        </View>

        {/* ── Receipt Attachment Section ──────────────────────────────── */}
        <View style={styles.receiptCard}>
          <View style={styles.receiptHeader}>
            <View style={styles.receiptHeaderLeft}>
              <Paperclip size={15} color={colors.textSecondary} />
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
              <AlertCircle size={15} color={colors.danger} />
              <Text style={styles.errorBannerText}>{receiptError}</Text>
            </View>
          ) : null}

          {transaction.receipt_url ? (
            transaction.receipt_url.toLowerCase().endsWith('.pdf') ? (
              <TouchableOpacity
                style={styles.pdfBox}
                onPress={() => Linking.openURL(resolveMediaUrl(transaction.receipt_url!))}
                activeOpacity={0.8}
              >
                <FileText size={24} color={colors.primary} />
                <View style={styles.pdfDetails}>
                  <Text style={styles.pdfTitle}>PDF Document Attached</Text>
                  <Text style={styles.pdfSubtext}>Tap to view or download full PDF</Text>
                </View>
                <ExternalLink size={15} color={colors.textMuted} />
              </TouchableOpacity>
            ) : resolveMediaUrl(transaction.receipt_url) ? (
              <TouchableOpacity onPress={() => setPreviewVisible(true)} activeOpacity={0.9}>
                <View style={styles.imageWrapper}>
                  <Image
                    source={{ uri: resolveMediaUrl(transaction.receipt_url), cache: 'force-cache' }}
                    style={styles.receiptImage}
                    resizeMode="cover"
                  />
                  <View style={styles.zoomBadge}>
                    <Maximize2 size={11} color={colors.white} />
                    <Text style={styles.zoomBadgeText}>Tap to Enlarge</Text>
                  </View>
                </View>
              </TouchableOpacity>
            ) : (
              <View style={styles.pdfBox}>
                <Paperclip size={20} color={colors.primary} />
                <View style={styles.pdfDetails}>
                  <Text style={styles.pdfTitle}>Receipt Attached</Text>
                  <Text style={styles.pdfSubtext}>Unable to preview image</Text>
                </View>
              </View>
            )
          ) : (
            <TouchableOpacity
              style={styles.uploadBox}
              onPress={handlePickReceipt}
              disabled={uploadReceiptMutation.isPending}
              activeOpacity={0.8}
            >
              {uploadReceiptMutation.isPending ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <>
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
                    {!canUploadReceipt ? 'Receipt uploads are available on Pro plan' : 'JPG, PNG up to 10MB'}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>

      {/* ── Image Preview Modal ───────────────────────────────────────── */}
      <Modal visible={previewVisible} transparent animationType="fade" onRequestClose={() => setPreviewVisible(false)}>
        <SafeAreaView style={styles.previewBackdrop}>
          <TouchableOpacity style={styles.previewClose} onPress={() => setPreviewVisible(false)}>
            <X size={24} color={colors.white} />
          </TouchableOpacity>
          {transaction.receipt_url && (
            <Image
              source={{ uri: resolveMediaUrl(transaction.receipt_url) }}
              style={styles.fullImage}
              resizeMode="contain"
            />
          )}
        </SafeAreaView>
      </Modal>
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  headerTitle: {
    ...typography.display.md,
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  closeBtn: {
    padding: 4,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },

  // ── Hero Section ───────────────────────────────────────────────────
  heroSection: {
    alignItems: 'center',
    paddingVertical: 16,
    marginBottom: 8,
  },
  typeIconBox: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  amountText: {
    ...typography.display.hero,
    fontSize: 32,
    fontWeight: '700',
    marginBottom: 4,
  },
  descriptionText: {
    ...typography.body.md,
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 10,
    paddingHorizontal: 16,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  typeBadgeText: {
    ...typography.body.sm,
    fontSize: 11,
    fontWeight: '600',
  },
  categoryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    borderRadius: 4,
  },
  categoryBadgeText: {
    ...typography.body.sm,
    fontSize: 11,
    color: colors.textMuted,
  },

  // ── Actions Row ────────────────────────────────────────────────────
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  editBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.brandPrimary,
    paddingVertical: 12,
    borderRadius: 4,
  },
  editBtnText: {
    fontFamily: typography.sans,
    fontSize: 12,
    color: colors.brandPrimaryText,
    fontWeight: '600',
  },
  deleteBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(244, 63, 94, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.25)',
    paddingVertical: 12,
    borderRadius: 4,
  },
  deleteBtnText: {
    ...typography.body.sm,
    fontSize: 12,
    color: colors.danger,
    fontWeight: '600',
  },

  // ── Details Card ───────────────────────────────────────────────────
  detailsCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    borderRadius: 6,
    padding: 16,
    marginBottom: 14,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  detailLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailLabel: {
    ...typography.body.sm,
    fontSize: 13,
    color: colors.textMuted,
  },
  detailValue: {
    ...typography.body.md,
    fontSize: 13,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  detailValueMono: {
    ...typography.tabular.sm,
    fontSize: 12,
    color: colors.textSecondary,
    maxWidth: '60%',
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderSubtle,
    marginVertical: 10,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    maxWidth: '60%',
    justifyContent: 'flex-end',
  },
  tagPill: {
    ...typography.body.sm,
    fontSize: 11,
    color: colors.textMuted,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.surfaceElevated,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 3,
  },

  // ── Receipt Card ───────────────────────────────────────────────────
  receiptCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    borderRadius: 6,
    padding: 16,
  },
  receiptHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  receiptHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  receiptTitle: {
    ...typography.body.md,
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  removeReceiptText: {
    ...typography.body.sm,
    fontSize: 12,
    color: colors.danger,
    fontWeight: '500',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(244, 63, 94, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.25)',
    padding: 8,
    borderRadius: 4,
    marginBottom: 10,
  },
  errorBannerText: {
    ...typography.body.sm,
    color: colors.danger,
    fontSize: 11,
  },
  uploadBox: {
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    borderStyle: 'dashed',
    borderRadius: 6,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    gap: 6,
  },
  uploadText: {
    ...typography.body.md,
    fontSize: 13,
    color: colors.textPrimary,
    fontWeight: '500',
  },
  uploadSubtext: {
    ...typography.body.sm,
    fontSize: 11,
    color: colors.textMuted,
  },
  proBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  proBadgeText: {
    ...typography.body.sm,
    fontSize: 10,
    color: colors.warning,
    fontWeight: '600',
  },
  pdfBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    backgroundColor: colors.surfaceElevated,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  pdfDetails: {
    flex: 1,
    gap: 2,
  },
  pdfTitle: {
    ...typography.body.md,
    fontSize: 13,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  pdfSubtext: {
    ...typography.body.sm,
    fontSize: 11,
    color: colors.textMuted,
  },
  imageWrapper: {
    width: '100%',
    height: 200,
    borderRadius: 6,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    position: 'relative',
  },
  receiptImage: {
    width: '100%',
    height: '100%',
  },
  zoomBadge: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  zoomBadgeText: {
    ...typography.body.sm,
    fontSize: 10,
    color: colors.white,
    fontWeight: '600',
  },
  previewBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewClose: {
    position: 'absolute',
    top: 40,
    right: 20,
    zIndex: 10,
    padding: 8,
  },
  fullImage: {
    width: '100%',
    height: '80%',
  },
});
