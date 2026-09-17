/**
 * Minimal react-native stub for vitest (node environment).
 * Covers the RN APIs our non-visual modules touch at import time or in
 * unit-testable paths. Anything rendering real components needs fuller
 * mocks — extend here deliberately, not ad hoc per test file.
 */

type Handler = (...args: never[]) => void;

export const Platform: { OS: string; select: (options: Record<string, unknown>) => unknown } = {
  OS: 'android',
  select: (options) => options.android ?? options.native ?? options.default,
};

export const Alert = {
  alert: (..._args: unknown[]) => {},
};

export const AppState = {
  currentState: 'active' as const,
  addEventListener: (_event: string, _handler: Handler) => ({ remove: () => {} }),
  removeEventListener: (_event: string, _handler: Handler) => {},
};

export const StyleSheet = {
  create: <T extends Record<string, unknown>>(styles: T): T => styles,
  flatten: (style: unknown) => style,
  hairlineWidth: 1,
};

export const Dimensions = {
  get: () => ({ width: 390, height: 844, scale: 2, fontScale: 1 }),
  addEventListener: (_event: string, _handler: Handler) => ({ remove: () => {} }),
};

export const useColorScheme = () => 'dark' as const;

export const Text = 'Text';
export const View = 'View';
export const TouchableOpacity = 'TouchableOpacity';
export const TextInput = 'TextInput';

export default { Alert, AppState, Dimensions, Platform, StyleSheet, useColorScheme, Text, View, TouchableOpacity, TextInput };

