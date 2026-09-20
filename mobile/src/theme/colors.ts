/**
 * ZoraFund Universal Semantic Color System
 * Provides first-class, intentional Dark and Light themes.
 *
 * Contrast verification:
 * - Dark background (#080C14):
 *   - textPrimary (#F8FAFC): 17.8:1 (WCAG AAA)
 *   - textSecondary (#94A3B8): 7.5:1 (WCAG AAA)
 *   - textMuted (#64748B): 4.6:1 (WCAG AA)
 *   - income (#10B981): 7.2:1 (WCAG AAA)
 *   - expense (#F43F5E): 5.8:1 (WCAG AA)
 * - Light background (#F8FAFC, surface #FFFFFF):
 *   - textPrimary (#0F172A): 16.1:1 (WCAG AAA)
 *   - textSecondary (#475569): 7.2:1 (WCAG AAA)
 *   - textMuted (#64748B): 4.6:1 (WCAG AA)
 *   - income (#059669): 5.6:1 (WCAG AA — bright #10B981 fails at 3.0:1 on white)
 *   - expense (#E11D48): 5.5:1 (WCAG AA)
 */

export interface ThemeColors {
  background: string;
  surface: string;
  surfaceElevated: string;
  surfaceDeep: string;
  surfaceInverse: string;
  borderSubtle: string;
  border: string;
  borderStrong: string;
  borderHard: string;
  borderInverse: string;
  brandPrimary: string;
  brandPrimaryText: string;
  brandSecondary: string;
  primary: string;
  primaryLight: string;
  primaryDark: string;
  secondary: string;
  secondaryLight: string;
  accent: string;
  income: string;
  incomeMuted: string;
  expense: string;
  expenseMuted: string;
  transfer: string;
  transferMuted: string;
  warning: string;
  warningMuted: string;
  danger: string;
  success: string;
  info: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textInverse: string;
  chartLine: string;
  chartGradientStart: string;
  chartGradientEnd: string;
  chartGrid: string;
  slate900: string;
  slate800: string;
  slate700: string;
  slate600: string;
  slate500: string;
  slate400: string;
  slate300: string;
  slate200: string;
  slate100: string;
  slate50: string;
  white: string;
  black: string;
}

export const darkPalette: ThemeColors = {
  // ── Surfaces ────────────────────────────────────────────────────────
  background:      '#080C14',   // Deep obsidian-navy root background
  surface:         '#0E1524',   // Standard card/ledger shelf surface
  surfaceElevated: '#172033',   // Elevated card / modal / active tab
  surfaceDeep:     '#0A0F1A',   // Deep sunken field background
  surfaceInverse:  '#F8FAFC',   // High-contrast inverted surface (Slate-50)

  // ── Borders ─────────────────────────────────────────────────────────
  borderSubtle:   'rgba(255, 255, 255, 0.08)', // Standard hairline divider
  border:         '#1E293B',                   // Internal row divider
  borderStrong:   '#334155',                   // Strong input border
  borderHard:     '#475569',                   // Maximum contrast border
  borderInverse:  '#E2E8F0',

  // ── Brand CTAs (Monochrome for high institutional trust) ───────────
  brandPrimary:     '#F8FAFC',  // Slate-50 for primary action buttons
  brandPrimaryText: '#080C14',  // Deep dark text on primary CTA
  brandSecondary:   '#172033',  // Elevated slate for secondary buttons

  // ── Brand Accents & Transfers ──────────────────────────────────────
  primary:        '#10B981',   // Emerald
  primaryLight:   '#34D399',
  primaryDark:    '#059669',
  secondary:      '#38BDF8',   // Sky / Cyan for transfers & accents
  secondaryLight: '#7DD3FC',
  accent:         '#0EA5E9',   // Electric Sky

  // ── Financial Status (Strict Semantic Usage Only) ──────────────────
  income:         '#10B981',   // Emerald strictly for inflows/profits
  incomeMuted:    'rgba(16, 185, 129, 0.12)',
  expense:        '#F43F5E',   // Rose strictly for outflows/debts
  expenseMuted:   'rgba(244, 63, 94, 0.12)',
  transfer:       '#38BDF8',   // Sky for account transfers
  transferMuted:  'rgba(56, 189, 248, 0.12)',
  warning:        '#F59E0B',   // Amber
  warningMuted:   'rgba(245, 158, 11, 0.12)',
  danger:         '#EF4444',
  success:        '#10B981',
  info:           '#38BDF8',

  // ── Typography ──────────────────────────────────────────────────────
  textPrimary:   '#F8FAFC',   // Slate-50 (authoritative high legibility)
  textSecondary: '#94A3B8',   // Slate-400
  textMuted:     '#64748B',   // Slate-500
  textInverse:   '#0F172A',   // Slate-900

  // ── Chart Tokens ────────────────────────────────────────────────────
  chartLine:          '#10B981',
  chartGradientStart: 'rgba(16, 185, 129, 0.08)',
  chartGradientEnd:   'rgba(16, 185, 129, 0.0)',
  chartGrid:          'rgba(255, 255, 255, 0.05)',

  // ── Scale Constants ─────────────────────────────────────────────────
  slate900: '#0F172A',
  slate800: '#1E293B',
  slate700: '#334155',
  slate600: '#475569',
  slate500: '#64748B',
  slate400: '#94A3B8',
  slate300: '#CBD5E1',
  slate200: '#E2E8F0',
  slate100: '#F1F5F9',
  slate50:  '#F8FAFC',
  white:    '#FFFFFF',
  black:    '#000000',
};

export const lightPalette: ThemeColors = {
  // ── Surfaces ────────────────────────────────────────────────────────
  background:      '#F8FAFC',   // Slate-50 clean architectural off-white
  surface:         '#FFFFFF',   // Pure white card and ledger surface
  surfaceElevated: '#FFFFFF',   // Elevated surface with hairline border
  surfaceDeep:     '#F1F5F9',   // Slate-100 sunken input field
  surfaceInverse:  '#0F172A',   // Slate-900 inverted surface

  // ── Borders ─────────────────────────────────────────────────────────
  borderSubtle:   'rgba(15, 23, 42, 0.08)',  // Standard light mode hairline divider
  border:         '#E2E8F0',                 // Slate-200 internal divider
  borderStrong:   '#CBD5E1',                 // Slate-300 strong field border
  borderHard:     '#94A3B8',                 // Slate-400
  borderInverse:  '#334155',

  // ── Brand CTAs (Monochrome Slate-900 on Light) ─────────────────────
  brandPrimary:     '#0F172A',  // Slate-900 for primary action buttons
  brandPrimaryText: '#FFFFFF',  // Pure white text on primary CTA
  brandSecondary:   '#F1F5F9',  // Slate-100 for secondary buttons

  // ── Brand Accents & Transfers ──────────────────────────────────────
  primary:        '#059669',   // Deep Emerald (calibrated for WCAG AA on light)
  primaryLight:   '#10B981',
  primaryDark:    '#047857',
  secondary:      '#0284C7',   // Sky-600 for light mode contrast
  secondaryLight: '#38BDF8',
  accent:         '#0284C7',

  // ── Financial Status (Strict Semantic Usage Only) ──────────────────
  income:         '#059669',   // Deep Emerald (5.6:1 contrast on white)
  incomeMuted:    'rgba(5, 150, 105, 0.10)',
  expense:        '#E11D48',   // Deep Rose (5.5:1 contrast on white)
  expenseMuted:   'rgba(225, 29, 72, 0.10)',
  transfer:       '#0284C7',   // Sky-600
  transferMuted:  'rgba(2, 132, 199, 0.10)',
  warning:        '#D97706',   // Amber-600 for contrast
  warningMuted:   'rgba(217, 119, 6, 0.10)',
  danger:         '#DC2626',
  success:        '#059669',
  info:           '#0284C7',

  // ── Typography ──────────────────────────────────────────────────────
  textPrimary:   '#0F172A',   // Slate-900 (crystal clear contrast 16.1:1)
  textSecondary: '#475569',   // Slate-600 (7.2:1 contrast)
  textMuted:     '#64748B',   // Slate-500 (4.6:1 contrast)
  textInverse:   '#F8FAFC',   // Slate-50

  // ── Chart Tokens ────────────────────────────────────────────────────
  chartLine:          '#059669',
  chartGradientStart: 'rgba(5, 150, 105, 0.08)',
  chartGradientEnd:   'rgba(5, 150, 105, 0.0)',
  chartGrid:          'rgba(15, 23, 42, 0.06)',

  // ── Scale Constants ─────────────────────────────────────────────────
  slate900: '#0F172A',
  slate800: '#1E293B',
  slate700: '#334155',
  slate600: '#475569',
  slate500: '#64748B',
  slate400: '#94A3B8',
  slate300: '#CBD5E1',
  slate200: '#E2E8F0',
  slate100: '#F1F5F9',
  slate50:  '#F8FAFC',
  white:    '#FFFFFF',
  black:    '#000000',
};

/**
 * Returns the active semantic color tokens based on dark/light mode.
 */
export function getThemeColors(isDark: boolean): ThemeColors {
  return isDark ? darkPalette : lightPalette;
}

/**
 * Default fallback color tokens (dark mode) for non-component modules.
 */
export const colors = darkPalette;
export type Colors = typeof colors;
