import { beforeEach, describe, expect, it, vi } from 'vitest';

const storage = new Map<string, string>();
vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: (k: string) => Promise.resolve(storage.get(k) ?? null),
    setItem: (k: string, v: string) => {
      storage.set(k, v);
      return Promise.resolve();
    },
    removeItem: (k: string) => {
      storage.delete(k);
      return Promise.resolve();
    },
  },
}));

import { useThemeStore } from './themeStore';

describe('themeStore', () => {
  beforeEach(() => {
    storage.clear();
    useThemeStore.setState({ themeMode: 'system' });
  });

  it('initializes with "system" as default mode', () => {
    expect(useThemeStore.getState().themeMode).toBe('system');
  });

  it('updates theme mode to light and persists to storage', async () => {
    await useThemeStore.getState().setThemeMode('light');
    expect(useThemeStore.getState().themeMode).toBe('light');
    expect(storage.get('zorafund_theme_mode')).toBe('light');
  });

  it('updates theme mode to dark and persists to storage', async () => {
    await useThemeStore.getState().setThemeMode('dark');
    expect(useThemeStore.getState().themeMode).toBe('dark');
    expect(storage.get('zorafund_theme_mode')).toBe('dark');
  });

  it('restores persisted theme mode during initializeTheme', async () => {
    storage.set('zorafund_theme_mode', 'dark');
    await useThemeStore.getState().initializeTheme();
    expect(useThemeStore.getState().themeMode).toBe('dark');
  });

  it('ignores invalid or corrupted values during initializeTheme', async () => {
    storage.set('zorafund_theme_mode', 'invalid_mode');
    await useThemeStore.getState().initializeTheme();
    // Remains system default
    expect(useThemeStore.getState().themeMode).toBe('system');
  });
});

