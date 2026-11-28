import { beforeEach, describe, expect, it, vi } from 'vitest';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLanguageStore, translate } from './languageStore';
import { TRANSLATIONS, type TranslationKey } from '../i18n/translations';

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

describe('languageStore & translations (en / bn)', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    useLanguageStore.setState({ language: 'en' });
  });

  it('defaults to English and switches to Bangla with persistence', async () => {
    expect(useLanguageStore.getState().language).toBe('en');
    await useLanguageStore.getState().setLanguage('bn');
    expect(useLanguageStore.getState().language).toBe('bn');

    useLanguageStore.setState({ language: 'en' });
    await useLanguageStore.getState().initializeLanguage();
    expect(useLanguageStore.getState().language).toBe('bn');
  });

  it('has complete English and Bangla translations for every key', () => {
    const enKeys = Object.keys(TRANSLATIONS.en) as TranslationKey[];
    for (const key of enKeys) {
      expect(translate('en', key).length).toBeGreaterThan(0);
      expect(translate('bn', key).length).toBeGreaterThan(0);
    }
  });

  it('uses device locale when no saved preference exists', async () => {
    const original = Intl.DateTimeFormat;
    const spy = vi.spyOn(Intl, 'DateTimeFormat').mockImplementation(
      () => ({ resolvedOptions: () => ({ locale: 'bn-BD' }) }) as unknown as Intl.DateTimeFormat
    );
    await useLanguageStore.getState().initializeLanguage();
    expect(useLanguageStore.getState().language).toBe('bn');
    spy.mockRestore();
    void original;
  });
});
