import { create } from 'zustand';

/**
 * One-shot handoff for the in-app camera screen.
 * The system camera intent freezes on several OEM devices (photo taken,
 * result never returns), so capture happens inside the app and the file
 * URI is passed back through this store instead of navigation params
 * (which would remount the form and wipe user input).
 */
interface ReceiptCaptureState {
  pendingUri: string | null;
  setPendingUri: (uri: string | null) => void;
  consumePendingUri: () => string | null;
}

export const useReceiptCaptureStore = create<ReceiptCaptureState>((set, get) => ({
  pendingUri: null,
  setPendingUri: (uri) => set({ pendingUri: uri }),
  consumePendingUri: () => {
    const uri = get().pendingUri;
    if (uri) set({ pendingUri: null });
    return uri;
  },
}));
