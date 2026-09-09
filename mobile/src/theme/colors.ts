export const colors = {
  background: '#090D16',
  surface: '#111827',
  surfaceElevated: '#1E293B',
  border: '#1E293B',
  borderLight: '#334155',

  // Brand Accents
  primary: '#10B981', // Emerald - Wealth, savings, income
  primaryLight: '#34D399',
  primaryDark: '#059669',
  secondary: '#38BDF8', // Sky - Accents, transfers
  secondaryLight: '#7DD3FC',

  // Financial Status Colors
  income: '#10B981',
  expense: '#F43F5E', // Vibrant rose
  transfer: '#38BDF8',
  danger: '#EF4444',
  warning: '#F59E0B',
  success: '#10B981',

  // Typography
  textPrimary: '#F8FAFC',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',
  textInverse: '#0F172A',
} as const;

export type Colors = typeof colors;
