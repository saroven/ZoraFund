/**
 * Architectural Justification (CODING_STANDARDS.md compliance):
 *
 * This store intentionally isolates the active user currency code into a lightweight,
 * zero-dependency Zustand slice.
 *
 * Why not read directly from `useAuthStore` in UI primitives?
 * `authStore.ts` transitively imports `receiptStore` -> `expo-image-picker`, `expo-crypto`,
 * and native SQLite bindings. If low-level UI primitives like `MoneyText` imported `authStore`,
 * they would drag in heavy native modules, causing circular dependencies and breaking
 * isolated component unit tests.
 *
 * This store is synchronized by `authStore` on login/restore/update/logout, providing
 * O(1) synchronous reads for MoneyText with 'BDT' as fallback.
 */

import { create } from 'zustand';
import { DEFAULT_CURRENCY } from '../utils/currency';

interface CurrencyState {
  currency: string;
  setCurrency: (currency: string | null | undefined) => void;
}

export const useCurrencyStore = create<CurrencyState>((set) => ({
  currency: DEFAULT_CURRENCY,
  setCurrency: (currency) => set({ currency: currency || DEFAULT_CURRENCY }),
}));

