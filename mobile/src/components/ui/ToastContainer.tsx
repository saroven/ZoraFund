import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Platform,
} from 'react-native';
import {
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Info,
  X,
  Trash2,
  HelpCircle,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useToastStore, ToastItem, ConfirmDialogItem } from '../../store/toastStore';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { Button } from './Button';

export function ToastContainer() {
  const insets = useSafeAreaInsets();
  const { toasts, activeConfirm, dismissToast, dismissConfirm } = useToastStore();

  const renderToastIcon = (type: ToastItem['type']) => {
    switch (type) {
      case 'success':
        return <CheckCircle2 size={18} color={colors.primary} />;
      case 'error':
        return <AlertCircle size={18} color={colors.danger} />;
      case 'warning':
        return <AlertTriangle size={18} color={colors.warning} />;
      case 'info':
      default:
        return <Info size={18} color="#3b82f6" />;
    }
  };

  const getBorderColor = (type: ToastItem['type']) => {
    switch (type) {
      case 'success':
        return colors.primary;
      case 'error':
        return colors.danger;
      case 'warning':
        return colors.warning;
      case 'info':
      default:
        return '#3b82f6';
    }
  };

  return (
    <>
      {/* Toast Banners Modal Overlay */}
      {toasts.length > 0 && (
        <Modal
          transparent
          animationType="none"
          visible={toasts.length > 0}
          onRequestClose={() => {}}
        >
          <View style={[styles.modalToastWrapper, { paddingTop: Math.max(insets.top + 8, Platform.OS === 'web' ? 18 : 50) }]} pointerEvents="box-none">
            {toasts.map((toast) => {
              const borderColor = getBorderColor(toast.type);
              return (
                <View
                  key={toast.id}
                  style={[styles.toastCard, { borderColor }]}
                >
                  <View style={styles.iconBox}>{renderToastIcon(toast.type)}</View>

                  <View style={styles.textBox}>
                    <Text style={[styles.toastTitle, { color: borderColor }]} numberOfLines={1}>
                      {toast.title}
                    </Text>
                    {Boolean(toast.message) && (
                      <Text style={styles.toastMessage} numberOfLines={4}>
                        {toast.message}
                      </Text>
                    )}
                  </View>

                  <TouchableOpacity
                    style={styles.closeBtn}
                    onPress={() => dismissToast(toast.id)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <X size={16} color={colors.textMuted} />
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        </Modal>
      )}

      {/* Confirmation Dialog Modal */}
      {activeConfirm && (
        <Modal
          transparent
          animationType="fade"
          visible={Boolean(activeConfirm)}
          onRequestClose={() => {
            if (activeConfirm.onCancel) activeConfirm.onCancel();
            dismissConfirm();
          }}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.confirmCard}>
              <View style={styles.confirmHeaderRow}>
                <View
                  style={[
                    styles.confirmIconBox,
                    {
                      backgroundColor: activeConfirm.isDestructive
                        ? `${colors.danger}20`
                        : `${colors.primary}20`,
                    },
                  ]}
                >
                  {activeConfirm.isDestructive ? (
                    <Trash2 size={20} color={colors.danger} />
                  ) : (
                    <HelpCircle size={20} color={colors.primary} />
                  )}
                </View>

                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.confirmTitle,
                      { color: activeConfirm.isDestructive ? colors.danger : colors.textPrimary },
                    ]}
                  >
                    {activeConfirm.title}
                  </Text>
                </View>
              </View>

              {Boolean(activeConfirm.message) && (
                <Text style={styles.confirmMessage}>{activeConfirm.message}</Text>
              )}

              {activeConfirm.options && activeConfirm.options.length > 0 ? (
                <View style={styles.confirmBtnStack}>
                  {activeConfirm.options.map((opt) => (
                    <Button
                      key={opt.text}
                      title={opt.text}
                      variant={opt.style === 'destructive' ? 'danger' : 'primary'}
                      onPress={() => {
                        if (opt.onPress) opt.onPress();
                        dismissConfirm();
                      }}
                      style={{ width: '100%' }}
                    />
                  ))}
                  <Button
                    title={activeConfirm.cancelText || 'CANCEL'}
                    variant="secondary"
                    onPress={() => {
                      if (activeConfirm.onCancel) activeConfirm.onCancel();
                      dismissConfirm();
                    }}
                    style={{ width: '100%' }}
                  />
                </View>
              ) : (
              <View style={styles.confirmBtnRow}>
                <Button
                  title={activeConfirm.cancelText || 'CANCEL'}
                  variant="secondary"
                  onPress={() => {
                    if (activeConfirm.onCancel) activeConfirm.onCancel();
                    dismissConfirm();
                  }}
                  style={{ flex: 1 }}
                />

                <Button
                  title={activeConfirm.confirmText || (activeConfirm.isDestructive ? 'DELETE' : 'CONFIRM')}
                  variant={activeConfirm.isDestructive ? 'danger' : 'primary'}
                  onPress={() => {
                    activeConfirm.onConfirm();
                    dismissConfirm();
                  }}
                  style={{ flex: 1 }}
                />
              </View>
              )}
            </View>
          </View>
        </Modal>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  modalToastWrapper: {
    flex: 1,
    paddingTop: Platform.OS === 'web' ? 20 : 54,
    paddingHorizontal: 16,
    alignItems: 'center',
    pointerEvents: 'box-none',
  },
  toastCard: {
    width: '100%',
    maxWidth: 480,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0c1322',
    borderWidth: 1.5,
    borderRadius: 2,
    padding: 12,
    paddingHorizontal: 14,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 10,
    elevation: 12,
  },
  iconBox: {
    marginRight: 10,
  },
  textBox: {
    flex: 1,
    paddingRight: 8,
  },
  toastTitle: {
    ...typography.monoPrimary.label,
    fontSize: 11.5,
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  toastMessage: {
    ...typography.body.sm,
    fontSize: 11.5,
    color: colors.textPrimary,
    lineHeight: 16,
  },
  closeBtn: {
    padding: 4,
  },

  /* Confirm Modal Overlay */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(5, 8, 15, 0.82)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  confirmCard: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: '#0c1322',
    borderWidth: 2,
    borderColor: colors.borderStrong,
    borderRadius: 2,
    padding: 20,
  },
  confirmHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  confirmIconBox: {
    width: 38,
    height: 38,
    borderRadius: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  confirmTitle: {
    ...typography.heading.sm,
    fontSize: 15,
    fontWeight: '700',
  },
  confirmMessage: {
    ...typography.body.sm,
    fontSize: 12.5,
    color: colors.textMuted,
    lineHeight: 18,
    marginBottom: 20,
  },
  confirmBtnRow: {
    flexDirection: 'row',
    gap: 10,
  },
  confirmBtnStack: {
    flexDirection: 'column',
    gap: 10,
  },
});
