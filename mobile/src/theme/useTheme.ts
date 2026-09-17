import { useColorScheme } from 'react-native';
import { useThemeStore, type ThemeMode } from '../store/themeStore';
import { getThemeColors, type ThemeColors } from './colors';

export interface UseThemeResult {
  colors: ThemeColors;
  isDark: boolean;
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
}

/**
 * Single source of truth hook for application theming.
 * Automatically resolves 'system', 'light', and 'dark' preferences without duplicate state.
 */
export function useTheme(): UseThemeResult {
  const themeMode = useThemeStore((state) => state.themeMode);
  const setThemeMode = useThemeStore((state) => state.setThemeMode);
  const systemScheme = useColorScheme();

  const isDark =
    themeMode === 'system'
      ? systemScheme !== 'light'
      : themeMode === 'dark';

  const colors = getThemeColors(isDark);

  return {
    colors,
    isDark,
    themeMode,
    setThemeMode,
  };
}

