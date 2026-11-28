import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { TRANSLATIONS, type AppLanguage, type TranslationKey } from '../i18n/translations';

interface LanguageState {
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => Promise<void>;
  initializeLanguage: () => Promise<void>;
}

const LANGUAGE_STORAGE_KEY = 'zorafund_language';

/**
 * Detects the device's native OS locale when no explicit user preference is saved.
 */
export function detectDeviceLanguage(): AppLanguage {
  try {
    const intlLocale = Intl.DateTimeFormat().resolvedOptions().locale;
    if (typeof intlLocale === 'string' && intlLocale.toLowerCase().startsWith('bn')) {
      return 'bn';
    }
  } catch {
    // Fallback to English if Intl is unavailable
  }
  return 'en';
}

export const useLanguageStore = create<LanguageState>((set) => ({
  language: 'en',

  setLanguage: async (lang: AppLanguage) => {
    set({ language: lang });
    try {
      await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
    } catch (e) {
      console.warn('Failed to persist language:', e);
    }
  },

  initializeLanguage: async () => {
    try {
      const saved = await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY);
      if (saved === 'en' || saved === 'bn') {
        set({ language: saved });
        return;
      }
      set({ language: detectDeviceLanguage() });
    } catch (e) {
      console.warn('Failed to restore language:', e);
    }
  },
}));

export function translate(language: AppLanguage, key: TranslationKey): string {
  return TRANSLATIONS[language][key] ?? TRANSLATIONS.en[key];
}

export function useTranslation() {
  const language = useLanguageStore((s) => s.language);
  const setLanguage = useLanguageStore((s) => s.setLanguage);
  const t = (key: TranslationKey) => translate(language, key);
  return { t, language, setLanguage };
}
