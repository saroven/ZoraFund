import { create } from 'zustand';
import { generateUuid } from '../utils/uuid';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastItem {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  duration?: number;
}

export interface ConfirmOption {
  text: string;
  onPress?: () => void;
  style?: 'default' | 'cancel' | 'destructive';
}

export interface ConfirmDialogItem {
  id: string;
  title: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
  isDestructive?: boolean;
  /**
   * Explicit visual tone. Replaces string-sniffing the title (e.g. a dialog
   * titled "Pause …" must pass tone:'warning' — copy changes must never
   * silently change severity).
   */
  tone?: 'warning' | 'destructive' | 'info';
  onConfirm: () => void;
  onCancel?: () => void;
  // Multi-option dialogs (3+ Alert.alert buttons, e.g. Take Photo /
  // Gallery / Cancel). When present, the confirm modal renders these
  // stacked instead of the single confirm button.
  options?: ConfirmOption[];
}

interface ToastStoreState {
  toasts: ToastItem[];
  activeConfirm: ConfirmDialogItem | null;
  showToast: (toast: Omit<ToastItem, 'id'>) => void;
  dismissToast: (id: string) => void;
  showConfirm: (confirm: Omit<ConfirmDialogItem, 'id'>) => void;
  dismissConfirm: () => void;
}

export const useToastStore = create<ToastStoreState>((set, get) => ({
  toasts: [],
  activeConfirm: null,

  showToast: ({ type, title, message, duration = 4000 }) => {
    const id = generateUuid();
    const newItem: ToastItem = { id, type, title, message, duration };

    set((state) => ({
      toasts: [newItem, ...state.toasts].slice(0, 4),
    }));

    if (duration > 0) {
      setTimeout(() => {
        get().dismissToast(id);
      }, duration);
    }
  },

  dismissToast: (id) => {
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    }));
  },

  showConfirm: (dialog) => {
    const id = generateUuid();
    set({
      activeConfirm: { ...dialog, id },
    });
  },

  dismissConfirm: () => {
    set({ activeConfirm: null });
  },
}));
