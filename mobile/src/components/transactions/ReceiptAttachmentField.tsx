import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { Paperclip, FileText, Lock, Camera } from 'lucide-react-native';
import { useTheme } from '../../theme/useTheme';
import { typography } from '../../theme/typography';
import { resolveMediaUrl } from '../../utils/imageUrl';

export interface ReceiptAttachmentFieldProps {
  /** A file just picked/captured in this session, not yet uploaded. */
  receiptFile: { uri: string; filename: string; mimeType: string } | null;
  /** A receipt already attached to the transaction being edited. */
  existingReceiptUrl: string | null;
  canUploadReceipt: boolean;
  onPick: () => void;
  onRemoveNew: () => void;
  onRemoveExisting: () => void;
}

/**
 * The "Attach Receipt / Invoice" section of the add/edit transaction form:
 * a newly-picked file preview, an already-attached receipt preview
 * (image/PDF/generic), or the upload prompt — whichever applies.
 */
export function ReceiptAttachmentField({
  receiptFile,
  existingReceiptUrl,
  canUploadReceipt,
  onPick,
  onRemoveNew,
  onRemoveExisting,
}: ReceiptAttachmentFieldProps) {
  const { colors } = useTheme();

  return (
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
            <TouchableOpacity onPress={onRemoveNew} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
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
            <TouchableOpacity onPress={onRemoveExisting} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Text style={[styles.removeReceiptText, { color: colors.danger }]}>Remove</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <TouchableOpacity
          style={[styles.uploadBox, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}
          onPress={onPick}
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
  );
}

const styles = StyleSheet.create({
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
