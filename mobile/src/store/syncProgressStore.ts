import { create } from 'zustand';

export type SyncPhase = 'idle' | 'bootstrap' | 'delta' | 'outbox';

interface EntityProgress {
  entity: string;
  received: number;
}

interface SyncProgressState {
  phase: SyncPhase;
  bootstrapTotal: number | null;
  bootstrapReceived: number;
  entities: EntityProgress[];
  lastError: string | null;
  setPhase: (phase: SyncPhase) => void;
  setBootstrapTotal: (total: number | null) => void;
  incrementEntity: (entity: string, count: number) => void;
  reset: () => void;
  setError: (msg: string | null) => void;
}

export const useSyncProgressStore = create<SyncProgressState>((set) => ({
  phase: 'idle',
  bootstrapTotal: null,
  bootstrapReceived: 0,
  entities: [],
  lastError: null,

  setPhase: (phase) => set({ phase, lastError: phase === 'idle' ? null : undefined as never }),
  setBootstrapTotal: (bootstrapTotal) => set({ bootstrapTotal }),
  incrementEntity: (entity, count) =>
    set((state) => {
      const idx = state.entities.findIndex((e) => e.entity === entity);
      const next = [...state.entities];
      if (idx >= 0) {
        next[idx] = { entity, received: next[idx].received + count };
      } else {
        next.push({ entity, received: count });
      }
      return { entities: next, bootstrapReceived: state.bootstrapReceived + count };
    }),
  reset: () =>
    set({
      phase: 'idle',
      bootstrapTotal: null,
      bootstrapReceived: 0,
      entities: [],
      lastError: null,
    }),
  setError: (lastError) => set({ lastError }),
}));
