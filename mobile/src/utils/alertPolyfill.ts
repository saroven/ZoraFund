import { Alert } from 'react-native';
import { useToastStore, ToastType } from '../store/toastStore';

/**
 * Polyfills React Native Alert.alert to render ZoraFund's dark neobrutalist
 * custom toasts and confirmation modals across Web, iOS, and Android.
 */
export function setupAlertPolyfill() {
  Alert.alert = (
    title: string,
    message?: string,
    buttons?: Array<{
      text?: string;
      onPress?: () => void;
      style?: 'default' | 'cancel' | 'destructive';
    }>
  ) => {
    // Confirmation dialog flow (2 or more buttons, e.g. Cancel + Delete/Confirm)
    if (buttons && buttons.length >= 2) {
      const cancelBtn = buttons.find((b) => b.style === 'cancel');
      const actionBtns = buttons.filter((b) => b !== cancelBtn);

      // 3+ buttons (e.g. Take Photo / Gallery / Cancel): pass every action
      // through — the confirm modal renders them stacked. Previously only
      // the first action was shown and the rest were silently dropped.
      if (actionBtns.length > 1) {
        useToastStore.getState().showConfirm({
          title,
          message,
          cancelText: cancelBtn?.text || 'CANCEL',
          onConfirm: () => {},
          onCancel: () => {
            if (cancelBtn?.onPress) cancelBtn.onPress();
          },
          options: actionBtns.map((b) => ({
            text: b.text || 'CONFIRM',
            onPress: b.onPress,
            style: b.style,
          })),
        });
        return;
      }

      const actionBtn = actionBtns[0] || buttons[buttons.length - 1];

      useToastStore.getState().showConfirm({
        title,
        message,
        cancelText: cancelBtn?.text || 'CANCEL',
        confirmText: actionBtn?.text || 'CONFIRM',
        isDestructive: actionBtn?.style === 'destructive',
        onConfirm: () => {
          if (actionBtn?.onPress) actionBtn.onPress();
        },
        onCancel: () => {
          if (cancelBtn?.onPress) cancelBtn.onPress();
        },
      });
      return;
    }

    // Toast notification flow (single or no buttons)
    let toastType: ToastType = 'info';
    const lowerTitle = (title || '').toLowerCase();
    const lowerMsg = (message || '').toLowerCase();

    if (
      lowerTitle.includes('error') ||
      lowerTitle.includes('failed') ||
      lowerTitle.includes('validation') ||
      lowerMsg.includes('error') ||
      lowerMsg.includes('failed')
    ) {
      toastType = 'error';
    } else if (
      lowerTitle.includes('success') ||
      lowerTitle.includes('saved') ||
      lowerTitle.includes('logged') ||
      lowerTitle.includes('done') ||
      lowerTitle.includes('sent') ||
      lowerTitle.includes('dispatched') ||
      lowerMsg.includes('success')
    ) {
      toastType = 'success';
    } else if (lowerTitle.includes('warning') || lowerTitle.includes('caution')) {
      toastType = 'warning';
    }

    useToastStore.getState().showToast({
      type: toastType,
      title: title || 'Notification',
      message: message || undefined,
    });

    // NOTE: single-button handlers are intentionally NOT auto-fired here.
    // Native Alert.alert runs onPress only after the user taps the button;
    // auto-firing caused invisible side effects (e.g. navigation running
    // before the user acknowledged the message).
  };
}
