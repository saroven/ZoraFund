/**
 * ZoraFund Color System — aligned with the web app's palette.
 * Dark theme for mobile, same accent vocabulary as the web's slate + emerald system.
 */
export const colors = {
  // ── Surfaces ─────────────────────────────────────────────────────
  background:      '#090D16',   // deepest page bg
  surface:         '#0F172A',   // card bg — matches web's off-white concept, dark equivalent
  surfaceElevated: '#1E293B',   // elevated card / sheet bg
  surfaceDeep:     '#0C1322',   // deepest elevated surface (toast cards, overlays)
  surfaceInverse:  '#F8FAFC',   // used for inverse (light) elements e.g. FAB icon bg

  // ── Borders ───────────────────────────────────────────────────────
  border:         '#1E293B',    // default subtle border
  borderStrong:   '#334155',    // stronger divider — used on neobrutalist card outlines
  borderHard:     '#475569',    // maximum contrast border (like web's border-slate-400)
  borderInverse:  '#E2E8F0',    // light border for inverse elements

  // ── Slate Scale (matches web's Tailwind slate) ────────────────────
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

  // ── Brand Accents (same as web) ───────────────────────────────────
  primary:      '#10B981',   // Emerald — income, savings, positive
  primaryLight: '#34D399',
  primaryDark:  '#059669',
  secondary:    '#38BDF8',   // Sky — accents, transfers
  secondaryLight: '#7DD3FC',

  // ── Financial Status ──────────────────────────────────────────────
  income:   '#10B981',   // emerald — matches web's emerald-800 green
  expense:  '#F43F5E',   // rose — matches web's rose-700
  transfer: '#38BDF8',   // sky
  danger:   '#EF4444',
  warning:  '#F59E0B',
  success:  '#10B981',

  // ── Typography ────────────────────────────────────────────────────
  textPrimary:   '#F8FAFC',   // slate-50
  textSecondary: '#94A3B8',   // slate-400
  textMuted:     '#64748B',   // slate-500
  textInverse:   '#0F172A',   // slate-900 — for use on light backgrounds

  // ── Monochrome + info ─────────────────────────────────────────────
  white: '#FFFFFF',
  black: '#000000',
  info:  '#3B82F6',   // blue — informational accents (toast info icon)
} as const;

export type Colors = typeof colors;
