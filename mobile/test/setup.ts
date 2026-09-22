import { vi } from 'vitest';

vi.mock('expo-local-authentication', () => ({
  hasHardwareAsync: () => Promise.resolve(false),
  isEnrolledAsync: () => Promise.resolve(false),
  authenticateAsync: () => Promise.resolve({ success: false }),
}));

vi.mock('expo-secure-store', () => {
  const store = new Map<string, string>();
  return {
    getItemAsync: (k: string) => Promise.resolve(store.get(k) ?? null),
    setItemAsync: (k: string, v: string) => {
      store.set(k, v);
      return Promise.resolve();
    },
    deleteItemAsync: (k: string) => {
      store.delete(k);
      return Promise.resolve();
    },
  };
});

vi.mock('expo-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
  }),
  useLocalSearchParams: () => ({}),
  useSegments: () => [],
  Link: 'Link',
  Redirect: 'Redirect',
  Slot: 'Slot',
  Stack: { Screen: 'Screen' },
  Tabs: { Screen: 'Screen' },
}));

vi.mock('expo-image-picker', () => ({
  requestMediaLibraryPermissionsAsync: () => Promise.resolve({ granted: false }),
  requestCameraPermissionsAsync: () => Promise.resolve({ granted: false }),
  launchImageLibraryAsync: () => Promise.resolve({ canceled: true, assets: [] }),
  launchCameraAsync: () => Promise.resolve({ canceled: true, assets: [] }),
  MediaTypeOptions: { Images: 'Images' },
}));

vi.mock('expo-sharing', () => ({
  isAvailableAsync: () => Promise.resolve(true),
  shareAsync: () => Promise.resolve(),
}));

