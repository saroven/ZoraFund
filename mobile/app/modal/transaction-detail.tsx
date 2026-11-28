import { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  SafeAreaView,
  Linking,
} from 'react-native';
import { Image } from 'expo-image';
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
  Copy,
} from 'lucide-react-native';
import { useReceiptCaptureStore } from '../../src/store/receiptCaptureStore';
import { useTranslation } from '../../src/store/languageStore';
import { useEntitlements } from '../../src/hooks/useEntitlements';
import { promptReceiptPicker, discardLocalReceipt } from '../../src/utils/receiptPicker';
import {
  useTransaction,
  useDeleteTransaction,
  useUploadReceipt,
  useDeleteReceipt,
} from '../../src/api/hooks/useTransactions';
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { MoneyText } from '../../src/components/ui/MoneyText';
import { ErrorState } from '../../src/components/ui/QueryState';
import { Skeleton } from '../../src/components/ui/Skeleton';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../src/theme/useTheme';
import { typography } from '../../src/theme/typography';
import { useCurrency } from '../../src/hooks/useCurrency';
import { formatDate } from '../../src/utils/dates';
import { resolveMediaUrl } from '../../src/utils/imageUrl';
import { useToastStore } from '../../src/store/toastStore';
import { getErrorMessage } from '../../src/utils/errorMessage';

export default function TransactionDetailModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { t } = useTranslation();
  const { resolveCurrency } = useCurrency();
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
          onSuccess: () => {
            setReceiptError(null);
            void discardLocalReceipt(file.uri);
          },
          onError: (err: unknown) => {
            const msg = getErrorMessage(err, 'Could not upload receipt image.');
            setReceiptError(msg);
            useToastStore.getState().showToast({ type: 'error', title: 'Upload Failed', message: msg });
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
        const filename = uri.split('/').pop() || 'receipt.jpg';
        handleUploadMediaAsset({ uri, filename, mimeType: 'image/jpeg' });
      }
    }, [handleUploadMediaAsset])
  );

  if (isLoading) {
    return (
      <ModalSheet style={[styles.container, { backgroundColor: colors.background }]}>
        <Skeleton.Detail rows={4} />
      </ModalSheet>
    );
  }

  if (isError || !transaction) {
    return (
      <ModalSheet style={[styles.container, { backgroundColor: colors.background }]}>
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
  const tone = isIncome ? 'income' : isExpense ? 'expense' : 'transfer';
  const amountColor = colors[tone];

  const handleEdit = () => {
    if (!id) return;
    router.push({ pathname: '/modal/add-transaction', params: { id } });
  };

  const handlePickReceipt = () => {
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
    <ModalSheet style={[styles.container, { backgroundColor: colors.background }]}>
      {/* ── Header ────────────────────────────────────────────────────── */}
      <View style={[styles.header, { borderBottomColor: colors.borderSubtle }]}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>{t('detail.transaction')}</Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity
            onPress={() =>
              router.replace({
                pathname: '/modal/add-transaction',
                params: { duplicateId: transaction.id },
              })
            }
            style={[
              styles.editBtn,
              { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
            ]}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={t('common.duplicate')}
          >
            <Copy size={13} color={colors.textPrimary} />
            <Text style={[styles.editBtnText, { color: colors.textPrimary }]}>{t('common.duplicate')}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleEdit}
            style={[
              styles.editBtn,
              { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
            ]}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Edit transaction"
          >
            <Edit2 size={13} color={colors.textPrimary} />
            <Text style={[styles.editBtnText, { color: colors.textPrimary }]}>{t('common.edit')}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => router.back()}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            style={styles.closeBtn}
            accessibilityRole="button"
            accessibilityLabel="Close modal"
          >
            <X size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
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
          <View style={[styles.typeIconBox, { backgroundColor: `${amountColor}15`, borderColor: `${amountColor}30` }]}>
            <Icon size={24} color={amountColor} />
          </View>

          <MoneyText
            value={transaction.amount}
            currency={resolveCurrency(transaction.currency || transaction.account?.currency)}
            variant="hero"
            tone={tone}
          />

          <Text style={[styles.descriptionText, { color: colors.textSecondary }]} numberOfLines={2}>
            {transaction.description || transaction.category?.name || 'Transaction'}
          </Text>

          <View style={styles.badgeRow}>
            <View style={[styles.typeBadge, { backgroundColor: `${amountColor}15`, borderColor: `${amountColor}30` }]}>
              <Text style={[styles.typeBadgeText, { color: amountColor }]}>
                {isIncome ? 'Income' : isExpense ? 'Expense' : 'Transfer'}
              </Text>
            </View>
            {transaction.category?.name && (
              <View style={[styles.categoryBadge, { backgroundColor: colors.surfaceElevated, borderColor: colors.borderSubtle }]}>
                <Text style={[styles.categoryBadgeText, { color: colors.textPrimary }]}>{transaction.category.name}</Text>
              </View>
            )}
          </View>
        </View>



        {/* ── Details Ledger Card ─────────────────────────────────────── */}
        <View style={[styles.detailsCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
          <View style={styles.detailRow}>
            <View style={styles.detailLabelRow}>
              <Calendar size={15} color={colors.textMuted} />
              <Text style={[styles.detailLabel, { color: colors.textMuted }]}>Date</Text>
            </View>
            <Text style={[styles.detailValue, { color: colors.textPrimary }]}>
              {formatDate(transaction.transaction_date || '')}
            </Text>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />

          <View style={styles.detailRow}>
            <View style={styles.detailLabelRow}>
              <Landmark size={15} color={colors.textMuted} />
              <Text style={[styles.detailLabel, { color: colors.textMuted }]}>
                {transaction.type === 'transfer' ? 'From Account' : 'Account'}
              </Text>
            </View>
            <Text style={[styles.detailValue, { color: colors.textPrimary }]}>
              {transaction.account?.name || 'Unassigned'}
            </Text>
          </View>

          {transaction.type === 'transfer' && transaction.to_account?.name && (
            <>
              <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />
              <View style={styles.detailRow}>
                <View style={styles.detailLabelRow}>
                  <Landmark size={15} color={colors.textMuted} />
                  <Text style={[styles.detailLabel, { color: colors.textMuted }]}>To Account</Text>
                </View>
                <Text style={[styles.detailValue, { color: colors.textPrimary }]}>{transaction.to_account.name}</Text>
              </View>
            </>
          )}

          {transaction.category && (
            <>
              <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />
              <View style={styles.detailRow}>
                <View style={styles.detailLabelRow}>
                  <Tag size={15} color={colors.textMuted} />
                  <Text style={[styles.detailLabel, { color: colors.textMuted }]}>Category</Text>
                </View>
                <Text style={[styles.detailValue, { color: colors.textPrimary }]}>{transaction.category.name}</Text>
              </View>
            </>
          )}

          {transaction.payee && (
            <>
              <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />
              <View style={styles.detailRow}>
                <View style={styles.detailLabelRow}>
                  <CreditCard size={15} color={colors.textMuted} />
                  <Text style={[styles.detailLabel, { color: colors.textMuted }]}>Payee</Text>
                </View>
                <Text style={[styles.detailValue, { color: colors.textPrimary }]}>{transaction.payee}</Text>
              </View>
            </>
          )}

          {transaction.reference && (
            <>
              <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />
              <View style={styles.detailRow}>
                <Text style={[styles.detailLabel, { color: colors.textMuted }]}>Reference</Text>
                <Text style={[styles.detailValueMono, { color: colors.textSecondary }]} numberOfLines={1} ellipsizeMode="middle">
                  {transaction.reference}
                </Text>
              </View>
            </>
          )}

          {Array.isArray(transaction.tags) && transaction.tags.length > 0 && (
            <>
              <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />
              <View style={styles.detailRow}>
                <View style={styles.detailLabelRow}>
                  <Tag size={15} color={colors.textMuted} />
                  <Text style={[styles.detailLabel, { color: colors.textMuted }]}>Tags</Text>
                </View>
                <View style={styles.tagRow}>
                  {transaction.tags.map((t) => (
                    <Text
                      key={t}
                      style={[
                        styles.tagPill,
                        { borderColor: colors.borderSubtle, backgroundColor: colors.surfaceElevated, color: colors.textMuted },
                      ]}
                    >
                      #{t}
                    </Text>
                  ))}
                </View>
              </View>
            </>
          )}
        </View>

        {/* ── Receipt Attachment Section ──────────────────────────────── */}
        <View style={[styles.receiptCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
          <View style={styles.receiptHeader}>
            <View style={styles.receiptHeaderLeft}>
              <Paperclip size={15} color={colors.textSecondary} />
              <Text style={[styles.receiptTitle, { color: colors.textSecondary }]}>Receipt / Invoice</Text>
            </View>
            {transaction.receipt_url && (
              <TouchableOpacity onPress={handleDeleteReceipt} disabled={isPending}>
                <Text style={[styles.removeReceiptText, { color: colors.danger }]}>Remove</Text>
              </TouchableOpacity>
            )}
          </View>

          {receiptError ? (
            <View style={[styles.errorBanner, { backgroundColor: `${colors.danger}15`, borderColor: `${colors.danger}40` }]}>
              <AlertCircle size={15} color={colors.danger} />
              <Text style={[styles.errorBannerText, { color: colors.danger }]}>{receiptError}</Text>
            </View>
          ) : null}

          {transaction.receipt_url ? (
            transaction.receipt_url.toLowerCase().endsWith('.pdf') ? (
              <TouchableOpacity
                style={[styles.pdfBox, { backgroundColor: colors.surfaceElevated, borderColor: colors.borderSubtle }]}
                onPress={() => Linking.openURL(resolveMediaUrl(transaction.receipt_url!))}
                activeOpacity={0.8}
              >
                <FileText size={24} color={colors.primary} />
                <View style={styles.pdfDetails}>
                  <Text style={[styles.pdfTitle, { color: colors.textPrimary }]}>PDF Document Attached</Text>
                  <Text style={[styles.pdfSubtext, { color: colors.textMuted }]}>Tap to view or download full PDF</Text>
                </View>
                <ExternalLink size={15} color={colors.textMuted} />
              </TouchableOpacity>
            ) : resolveMediaUrl(transaction.receipt_url) ? (
              <TouchableOpacity onPress={() => setPreviewVisible(true)} activeOpacity={0.9}>
                <View style={[styles.imageWrapper, { borderColor: colors.borderSubtle }]}>
                  <Image
                    source={{ uri: resolveMediaUrl(transaction.receipt_url) }}
                    style={styles.receiptImage}
                    contentFit="cover"
                    cachePolicy="disk"
                  />
                  <View style={styles.zoomBadge}>
                    <Maximize2 size={11} color={colors.white} />
                    <Text style={styles.zoomBadgeText}>Tap to Enlarge</Text>
                  </View>
                </View>
              </TouchableOpacity>
            ) : (
              <View style={[styles.pdfBox, { backgroundColor: colors.surfaceElevated, borderColor: colors.borderSubtle }]}>
                <Paperclip size={20} color={colors.primary} />
                <View style={styles.pdfDetails}>
                  <Text style={[styles.pdfTitle, { color: colors.textPrimary }]}>Receipt Attached</Text>
                  <Text style={[styles.pdfSubtext, { color: colors.textMuted }]}>Unable to preview image</Text>
                </View>
              </View>
            )
          ) : (
            <TouchableOpacity
              style={[styles.uploadBox, { borderColor: colors.borderSubtle }]}
              onPress={handlePickReceipt}
              disabled={uploadReceiptMutation.isPending}
              activeOpacity={0.8}
            >
              {uploadReceiptMutation.isPending ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <>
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
                    {!canUploadReceipt ? 'Receipt uploads are available on Pro plan' : 'JPG, PNG up to 10MB'}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          )}
        </View>

        {/* ── Destructive Action ────────────────────────────────────── */}
        <TouchableOpacity
          style={[styles.deleteBtn, { borderColor: `${colors.danger}30`, backgroundColor: `${colors.danger}0A` }]}
          onPress={handleDeleteTransaction}
          disabled={isPending}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Delete transaction"
        >
          <Trash2 size={15} color={colors.danger} />
          <Text style={[styles.deleteBtnText, { color: colors.danger }]}>Delete Transaction</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* ── Image Preview Modal ───────────────────────────────────────── */}
      <Modal visible={previewVisible} transparent animationType="fade" onRequestClose={() => setPreviewVisible(false)}>
        <SafeAreaView style={styles.previewBackdrop}>
          <TouchableOpacity
            style={styles.previewClose}
            onPress={() => setPreviewVisible(false)}
            accessibilityRole="button"
            accessibilityLabel="Close receipt preview"
          >
            <X size={24} color="#FFFFFF" />
          </TouchableOpacity>
          {transaction.receipt_url && (
            <Image
              source={{ uri: resolveMediaUrl(transaction.receipt_url) }}
              style={styles.fullImage}
              contentFit="contain"
              cachePolicy="disk"
            />
          )}
        </SafeAreaView>
      </Modal>
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerTitle: {
    ...typography.heading.md,
    fontWeight: '700',
  },
  closeBtn: {
    padding: 4,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
  },
  editBtnText: {
    ...typography.body.sm,
    fontSize: 12,
    fontWeight: '600',
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 16,
  },
  deleteBtnText: {
    ...typography.body.sm,
    fontSize: 13,
    fontWeight: '600',
  },
  scrollContent: {
    padding: 16,
  },
  heroSection: {
    alignItems: 'center',
    paddingVertical: 20,
    gap: 8,
  },
  typeIconBox: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  descriptionText: {
    ...typography.body.md,
    fontSize: 14,
    textAlign: 'center',
    maxWidth: '85%',
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 4,
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1,
  },
  typeBadgeText: {
    ...typography.body.xs,
    fontWeight: '600',
  },
  categoryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1,
  },
  categoryBadgeText: {
    ...typography.body.xs,
    fontWeight: '600',
  },

  detailsCard: {
    borderWidth: 1,
    borderRadius: 8,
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
  },
  detailValue: {
    ...typography.body.md,
    fontWeight: '600',
  },
  detailValueMono: {
    ...typography.tabular.sm,
    maxWidth: '60%',
  },
  divider: {
    height: 1,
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
    ...typography.body.xs,
    borderWidth: 1,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  receiptCard: {
    borderWidth: 1,
    borderRadius: 8,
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
    fontWeight: '600',
  },
  removeReceiptText: {
    ...typography.body.sm,
    fontWeight: '500',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    padding: 8,
    borderRadius: 6,
    marginBottom: 10,
  },
  errorBannerText: {
    ...typography.body.sm,
  },
  uploadBox: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 8,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  uploadText: {
    ...typography.body.md,
    fontWeight: '500',
  },
  uploadSubtext: {
    ...typography.body.xs,
  },
  proBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  proBadgeText: {
    ...typography.body.xs,
    fontWeight: '600',
  },
  pdfBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
  },
  pdfDetails: {
    flex: 1,
    gap: 2,
  },
  pdfTitle: {
    ...typography.body.md,
    fontWeight: '600',
  },
  pdfSubtext: {
    ...typography.body.xs,
  },
  imageWrapper: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 1,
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
    ...typography.body.xs,
    color: '#FFFFFF',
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
