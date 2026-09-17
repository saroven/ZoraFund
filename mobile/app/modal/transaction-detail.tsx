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
import { Card } from '../../src/components/ui/Card';
import { HeaderTag } from '../../src/components/ui/HeaderTag';
import { Button } from '../../src/components/ui/Button';
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../src/theme/colors';
import { radii } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';
import { useCurrency } from '../../src/hooks/useCurrency';
import { formatDate } from '../../src/utils/dates';
import { resolveMediaUrl } from '../../src/utils/imageUrl';
import { useToastStore } from '../../src/store/toastStore';
import { getErrorMessage } from '../../src/utils/errorMessage';

export default function TransactionDetailModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { formatWith, resolveCurrency } = useCurrency();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { hasFeature } = useEntitlements();
  const canUploadReceipt = hasFeature('receipt_upload');

  const [receiptError, setReceiptError] = useState<string | null>(null);
  const [previewVisible, setPreviewVisible] = useState<boolean>(false);

  const { data: transaction, isLoading } = useTransaction(id);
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

  // Pick up photos captured in the in-app camera.
  // NOTE: must stay above any early return to keep hook order stable.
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

  if (isLoading || !transaction) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const isIncome = transaction.type === 'credit';
  const isExpense = transaction.type === 'debit';
  const amountColor = isIncome ? colors.income : isExpense ? colors.expense : colors.transfer;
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
      confirmText: 'REMOVE',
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
      title: 'Delete Record',
      message: 'Remove this transaction record? Account balances will be recalculated.',
      confirmText: 'DELETE',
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

  return (
    <ModalSheet style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={{ flex: 1, paddingRight: 12 }}>
          <HeaderTag label="TRANSACTION RECORD" />
          <Text style={styles.headerTitle} numberOfLines={1}>
            {transaction.description || transaction.category?.name || 'Transaction Details'}
          </Text>
        </View>
        <TouchableOpacity onPress={() => router.back()} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <X size={22} color={colors.textMuted} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom + 20, 32) },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        {/* Amount & Type Banner Card */}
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
            {prefix}{formatWith(transaction.amount || 0, resolveCurrency(transaction.currency || transaction.account?.currency))}
          </Text>

          <Text style={styles.descriptionText}>
            {transaction.description || transaction.category?.name || 'Transaction'}
          </Text>

          <View style={styles.badgeRow}>
            <View style={styles.typeBadge}>
              <Text style={styles.typeBadgeText}>{(transaction.type ?? 'debit').toUpperCase()}</Text>
            </View>
            {transaction.category?.name && (
              <View style={styles.categoryBadge}>
                <Text style={styles.categoryBadgeText}>{transaction.category.name.toUpperCase()}</Text>
              </View>
            )}
          </View>
        </Card>

        {/* Details Grid Card */}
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
              <Landmark size={16} color={colors.textMuted} />
              <Text style={styles.detailLabel}>{transaction.type === 'transfer' ? 'From Account' : 'Account'}</Text>
            </View>
            <Text style={styles.detailValue}>{transaction.account?.name || 'Unassigned'}</Text>
          </View>

          {transaction.type === 'transfer' && transaction.to_account?.name && (
            <>
              <View style={styles.divider} />
              <View style={styles.detailRow}>
                <View style={styles.detailLabelRow}>
                  <Landmark size={16} color={colors.textMuted} />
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
                  <Tag size={16} color={colors.textMuted} />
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
                  <CreditCard size={16} color={colors.textMuted} />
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
                  <Tag size={16} color={colors.textMuted} />
                  <Text style={styles.detailLabel}>Tags</Text>
                </View>
                <View style={styles.tagRow}>
                  {transaction.tags.map((t) => (
                    <Text key={t} style={styles.tagPill}>
                      #{String(t).toUpperCase()}
                    </Text>
                  ))}
                </View>
              </View>
            </>
          )}
        </Card>

        {/* Action Buttons Section */}
        <View style={styles.actionsCard}>
          <View style={styles.actionRow}>
            <Button
              title="EDIT RECORD"
              onPress={handleEdit}
              variant="secondary"
              style={styles.flexBtn}
            />
            <Button
              title="DELETE"
              onPress={handleDeleteTransaction}
              variant="danger"
              loading={deleteTxMutation.isPending}
              style={styles.flexBtn}
            />
          </View>
        </View>

        {/* Receipt Attachment Section */}
        <Card style={styles.receiptCard}>
          <View style={styles.receiptHeader}>
            <View style={styles.receiptHeaderLeft}>
              <Paperclip size={16} color={colors.primary} />
              <Text style={styles.receiptTitle}>RECEIPT / INVOICE</Text>
            </View>
            {transaction.receipt_url && (
              <TouchableOpacity onPress={handleDeleteReceipt} disabled={isPending}>
                <Text style={styles.removeReceiptText}>REMOVE</Text>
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
            transaction.receipt_url.toLowerCase().endsWith('.pdf') ? (
              <TouchableOpacity
                style={styles.pdfBox}
                onPress={() => Linking.openURL(resolveMediaUrl(transaction.receipt_url!))}
                activeOpacity={0.8}
              >
                <FileText size={28} color={colors.primary} />
                <View style={styles.pdfDetails}>
                  <Text style={styles.pdfTitle}>PDF DOCUMENT ATTACHED</Text>
                  <Text style={styles.pdfSubtext}>Tap to view or download full PDF</Text>
                </View>
                <ExternalLink size={16} color={colors.textMuted} />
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
                    <Text style={styles.zoomBadgeText}>TAP TO ENLARGE</Text>
                  </View>
                </View>
              </TouchableOpacity>
            ) : (
              <View style={styles.pdfBox}>
                <Paperclip size={24} color={colors.primary} />
                <View style={styles.pdfDetails}>
                  <Text style={styles.pdfTitle}>RECEIPT ATTACHED</Text>
                  <Text style={styles.pdfSubtext}>Unable to preview image</Text>
                </View>
              </View>
            )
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
                    <Camera size={22} color={colors.textMuted} />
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
      </ScrollView>

      {/* Full-Screen Receipt Image Modal */}
      {transaction?.receipt_url && !transaction.receipt_url.toLowerCase().endsWith('.pdf') && (
        <Modal
          visible={previewVisible}
          transparent
          animationType="fade"
          onRequestClose={() => setPreviewVisible(false)}
        >
          <View style={styles.previewModalOverlay}>
            <SafeAreaView style={styles.previewModalSafeArea}>
              <View style={styles.previewModalHeader}>
                <Text style={styles.previewModalTitle}>ATTACHED RECEIPT</Text>
                <TouchableOpacity
                  onPress={() => setPreviewVisible(false)}
                  hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                >
                  <X size={22} color={colors.white} />
                </TouchableOpacity>
              </View>
              <View style={styles.previewImageContainer}>
                {resolveMediaUrl(transaction.receipt_url) ? (
                  <Image
                    source={{ uri: resolveMediaUrl(transaction.receipt_url), cache: 'force-cache' }}
                    style={styles.fullScreenImage}
                    resizeMode="contain"
                  />
                ) : null}
              </View>
            </SafeAreaView>
          </View>
        </Modal>
      )}
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1.5,
    borderBottomColor: colors.borderStrong,
  },
  headerTitle: { ...typography.heading.card, color: colors.textPrimary, fontSize: 18 },
  headerSubtitle: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.primary,
    marginBottom: 2,
  },

  scrollContent: { padding: 16, paddingBottom: 60 },

  // Amount & Type Banner Card
  amountCard: {
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
  },
  typeIconBox: {
    width: 54,
    height: 54,
    borderRadius: radii.circle,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  amountText: {
    ...typography.display.lg,
    fontSize: 26,
    fontWeight: '700',
    marginBottom: 4,
  },
  descriptionText: {
    ...typography.heading.card,
    fontSize: 16,
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: 10,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: 2,
  },
  typeBadgeText: {
    ...typography.monoPrimary.tiny,
    color: colors.textSecondary,
    fontSize: 10,
    fontWeight: '700',
  },
  categoryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: 2,
  },
  categoryBadgeText: {
    ...typography.monoPrimary.tiny,
    color: colors.textMuted,
    fontSize: 10,
  },

  // Details Grid Card
  detailsCard: {
    padding: 16,
    marginBottom: 16,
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
    color: colors.textMuted,
  },
  detailValue: {
    ...typography.monoPrimary.sm,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  detailValueMono: {
    ...typography.monoPrimary.tiny,
    color: colors.textSecondary,
    fontSize: 11,
    maxWidth: '60%',
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderStrong,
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
    ...typography.monoPrimary.tiny,
    fontSize: 9,
    color: colors.textMuted,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 2,
  },

  // Action Buttons Section
  actionsCard: {
    marginBottom: 16,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  flexBtn: {
    flex: 1,
  },

  // Receipt Card
  receiptCard: {
    padding: 16,
    marginBottom: 16,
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
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.textPrimary,
  },
  removeReceiptText: {
    ...typography.monoPrimary.tiny,
    color: colors.danger,
    fontWeight: '700',
    fontSize: 10,
  },
  imageWrapper: {
    width: '100%',
    height: 200,
    borderRadius: 2,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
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
    borderRadius: 2,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  zoomBadgeText: {
    ...typography.monoPrimary.tiny,
    fontSize: 9,
    color: colors.white,
    fontWeight: '700',
  },
  pdfBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    backgroundColor: `${colors.primary}10`,
    borderWidth: 1.5,
    borderColor: `${colors.primary}40`,
    borderRadius: 2,
  },
  pdfDetails: {
    flex: 1,
  },
  pdfTitle: {
    ...typography.monoPrimary.label,
    fontSize: 11,
    color: colors.primary,
  },
  pdfSubtext: {
    ...typography.body.sm,
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 2,
  },
  uploadBox: {
    paddingVertical: 24,
    alignItems: 'center',
    borderRadius: 2,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    backgroundColor: colors.background,
  },
  uploadText: {
    ...typography.heading.sm,
    fontSize: 13,
    color: colors.textPrimary,
    marginTop: 8,
  },
  uploadSubtext: {
    ...typography.body.sm,
    fontSize: 11,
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
    marginTop: 10,
    marginBottom: 4,
  },
  errorBannerText: {
    flex: 1,
    ...typography.body.sm,
    color: colors.danger,
  },
  previewModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.92)',
  },
  previewModalSafeArea: {
    flex: 1,
  },
  previewModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.15)',
  },
  previewModalTitle: {
    ...typography.monoPrimary.label,
    fontSize: 12,
    color: colors.white,
  },
  previewImageContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 12,
  },
  fullScreenImage: {
    width: '100%',
    height: '100%',
  },
});
