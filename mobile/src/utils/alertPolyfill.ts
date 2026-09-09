import { Alert, Platform } from 'react-native';

export function setupAlertPolyfill() {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    Alert.alert = (
      title: string,
      message?: string,
      buttons?: Array<{
        text?: string;
        onPress?: () => void;
        style?: 'default' | 'cancel' | 'destructive';
      }>
    ) => {
      let fullMessage = '';
      if (title && message) {
        fullMessage = title + '\n\n' + message;
      } else if (title) {
        fullMessage = title;
      } else if (message) {
        fullMessage = message;
      }

      if (!buttons || buttons.length <= 1) {
        window.alert(fullMessage);
        if (buttons && buttons[0]?.onPress) {
          buttons[0].onPress();
        }
        return;
      }

      // Confirmation flow (2 or more buttons, e.g. Cancel + Delete/Confirm)
      const cancelBtn = buttons.find((b) => b.style === 'cancel');
      const actionBtn = buttons.find((b) => b !== cancelBtn) || buttons[buttons.length - 1];

      const confirmed = window.confirm(fullMessage);
      if (confirmed) {
        if (actionBtn?.onPress) {
          actionBtn.onPress();
        }
      } else {
        if (cancelBtn?.onPress) {
          cancelBtn.onPress();
        }
      }
    };
  }
}
