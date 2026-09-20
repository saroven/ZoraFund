import { create } from 'zustand';

interface PendingSelectionState {
  pendingAccountId: string | null;
  pendingCategoryId: string | null;
  stageAccount: (id: string) => void;
  stageCategory: (id: string) => void;
  consumeAccount: () => string | null;
  consumeCategory: () => string | null;
}

export const usePendingSelectionStore = create<PendingSelectionState>((set, get) => ({
  pendingAccountId: null,
  pendingCategoryId: null,

  stageAccount: (id) => set({ pendingAccountId: id }),
  stageCategory: (id) => set({ pendingCategoryId: id }),

  consumeAccount: () => {
    const id = get().pendingAccountId;
    if (id) set({ pendingAccountId: null });
    return id;
  },
  consumeCategory: () => {
    const id = get().pendingCategoryId;
    if (id) set({ pendingCategoryId: null });
    return id;
  },
}));
