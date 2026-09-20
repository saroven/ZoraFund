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
import { useToastStore, ToastItem } from '../../store/toastStore';
import { useTheme } from '../../theme/useTheme';
import { typography } from '../../theme/typography';
import { Button } from './Button';

export function ToastContainer() {
  const { colors } = useTheme();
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
        return <Info size={18} color={colors.info} />;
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
        return colors.info;
    }
  };

  return (
    <>
      {/* Toast Banners Floating Overlay (non-blocking) */}
      {toasts.length > 0 && (
        <View
          style={[
            styles.toastContainer,
            { paddingTop: Math.max(insets.top + 8, Platform.OS === 'web' ? 18 : 50) },
          ]}
          pointerEvents="box-none"
        >
          {toasts.map((toast) => {
            const borderColor = getBorderColor(toast.type);
            return (
              <View
                key={toast.id}
                style={[
                  styles.toastCard,
                  { borderColor, backgroundColor: colors.surfaceDeep },
                ]}
                pointerEvents="auto"
              >
                <View style={styles.iconBox}>{renderToastIcon(toast.type)}</View>

                <View style={styles.textBox}>
                  <Text style={[styles.toastTitle, { color: borderColor }]} numberOfLines={1}>
                    {toast.title}
                  </Text>
                  {Boolean(toast.message) && (
                    <Text style={[styles.toastMessage, { color: colors.textPrimary }]} numberOfLines={4}>
                      {toast.message}
                    </Text>
                  )}
                </View>

                <TouchableOpacity
                  style={styles.closeBtn}
                  onPress={() => dismissToast(toast.id)}
                  hitSlop={{ top: 14, bottom: 14, left: 14, right: 14 }}
                  accessibilityRole="button"
                  accessibilityLabel="Dismiss notification"
                >
                  <X size={16} color={colors.textMuted} />
                </TouchableOpacity>
              </View>
            );
          })}
        </View>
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
            <View
              style={[
                styles.confirmCard,
                { backgroundColor: colors.surfaceDeep, borderColor: colors.borderSubtle },
              ]}
            >
              {(() => {
                const tone = activeConfirm.tone
                  ?? (activeConfirm.isDestructive ? 'destructive' : 'info');
                const isWarning = tone === 'warning';
                const isDestructiveTone = tone === 'destructive';

                const iconBgColor = isWarning
                  ? `${colors.warning}20`
                  : isDestructiveTone
                  ? `${colors.danger}20`
                  : `${colors.primary}20`;

                const titleColor = isWarning
                  ? colors.warning
                  : isDestructiveTone
                  ? colors.danger
                  : colors.textPrimary;

                return (
                  <View style={styles.confirmHeaderRow}>
                    <View style={[styles.confirmIconBox, { backgroundColor: iconBgColor }]}>
                      {isWarning ? (
                        <AlertTriangle size={20} color={colors.warning} />
                      ) : isDestructiveTone ? (
                        <Trash2 size={20} color={colors.danger} />
                      ) : (
                        <HelpCircle size={20} color={colors.primary} />
                      )}
                    </View>

                    <View style={{ flex: 1 }}>
                      <Text style={[styles.confirmTitle, { color: titleColor }]}>
                        {activeConfirm.title}
                      </Text>
                    </View>
                  </View>
                );
              })()}

              {Boolean(activeConfirm.message) && (
                <Text style={[styles.confirmMessage, { color: colors.textMuted }]}>
                  {activeConfirm.message}
                </Text>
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
                    title={activeConfirm.cancelText || 'Cancel'}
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
                  title={activeConfirm.cancelText || 'Cancel'}
                  variant="secondary"
                  onPress={() => {
                    if (activeConfirm.onCancel) activeConfirm.onCancel();
                    dismissConfirm();
                  }}
                  style={{ flex: 1 }}
                />

                <Button
                  title={activeConfirm.confirmText || (activeConfirm.isDestructive ? 'Delete' : 'Confirm')}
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
  toastContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    alignItems: 'center',
    zIndex: 50,
    elevation: 8,
  },
  toastCard: {
    width: '100%',
    maxWidth: 480,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 6,
    padding: 12,
    paddingHorizontal: 14,
    marginBottom: 8,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.45,
        shadowRadius: 10,
      },
      android: {
        elevation: 12,
      },
      default: {
        boxShadow: '0px 6px 10px #00000073',
      },
    }),
  },
  iconBox: {
    marginRight: 10,
  },
  textBox: {
    flex: 1,
    paddingRight: 8,
  },
  toastTitle: {
    ...typography.body.bold,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 2,
  },
  toastMessage: {
    ...typography.body.sm,
    fontSize: 11.5,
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
    borderWidth: 1,
    borderRadius: 8,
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
    borderRadius: 6,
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
