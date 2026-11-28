import { beforeEach, describe, expect, it, vi } from 'vitest';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { hasSeenOnboardingTour, markOnboardingTourSeen } from './onboardingTour';

vi.mock('@react-native-async-storage/async-storage', () => {
  const store = new Map<string, string>();
  return {
    default: {
      getItem: vi.fn(async (key: string) => store.get(key) ?? null),
      setItem: vi.fn(async (key: string, value: string) => {
        store.set(key, value);
      }),
      clear: vi.fn(async () => {
        store.clear();
      }),
    },
  };
});

describe('onboardingTour storage helper', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('returns false when a user has not seen the tour', async () => {
    expect(await hasSeenOnboardingTour('user-1')).toBe(false);
  });

  it('persists tour completion per user', async () => {
    await markOnboardingTourSeen('user-1');
    expect(await hasSeenOnboardingTour('user-1')).toBe(true);
    expect(await hasSeenOnboardingTour('user-2')).toBe(false);
  });
});
