import { Platform } from 'react-native';

/**
 * ZoraFund Typography System — mirrors the web app's three-font design language:
 *   serif   → display/brand moments (titles, hero numbers)
 *   mono    → data labels, financial figures, status pills
 *   sans    → body text, descriptions
 */
export const typography = {
  // Font families
  serif: Platform.select({ ios: 'Georgia', android: 'serif', default: 'serif' }),
  mono: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
  sans: Platform.select({ ios: 'System', android: 'sans-serif', default: 'sans-serif' }),

  // Display scale (serif) — hero numbers, screen titles
  display: {
    xl:   { fontFamily: Platform.select({ ios: 'Georgia', android: 'serif', default: 'serif' }), fontSize: 36, fontWeight: '700' as const, letterSpacing: -0.5 },
    lg:   { fontFamily: Platform.select({ ios: 'Georgia', android: 'serif', default: 'serif' }), fontSize: 28, fontWeight: '700' as const, letterSpacing: -0.5 },
    md:   { fontFamily: Platform.select({ ios: 'Georgia', android: 'serif', default: 'serif' }), fontSize: 22, fontWeight: '700' as const },
  },

  // Mono scale — all financial numbers, uppercase labels
  monoPrimary: {
    hero:   { fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }), fontSize: 30, fontWeight: '700' as const, letterSpacing: -0.5 },
    lg:     { fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }), fontSize: 18, fontWeight: '700' as const },
    md:     { fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }), fontSize: 14, fontWeight: '700' as const },
    sm:     { fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }), fontSize: 12, fontWeight: '700' as const },
    label:  { fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }), fontSize: 10, fontWeight: '700' as const, letterSpacing: 1.2, textTransform: 'uppercase' as const },
    tiny:   { fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }), fontSize: 9,  fontWeight: '700' as const, letterSpacing: 1.0, textTransform: 'uppercase' as const },
  },

  // Sans scale — body, descriptions
  body: {
    lg:   { fontSize: 15, fontWeight: '400' as const, lineHeight: 22 },
    md:   { fontSize: 13, fontWeight: '400' as const, lineHeight: 19 },
    sm:   { fontSize: 11, fontWeight: '400' as const, lineHeight: 16 },
    bold: { fontSize: 13, fontWeight: '600' as const },
  },
} as const;
