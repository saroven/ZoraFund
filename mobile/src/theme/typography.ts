import { Platform } from 'react-native';

/**
 * ZoraFund Typography System — Unified Design Tokens:
 *   sans  → display titles, screen headers, card names, body copy
 *   mono  → financial figures, percentages, uppercase status pills & badges
 */

const sansFont = Platform.select({ ios: 'System', android: 'sans-serif', default: 'sans-serif' });
const monoFont = Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' });

export const typography = {
  // Font families
  serif: sansFont, // Standardized to sans-serif across all cards & screens
  mono: monoFont,
  sans: sansFont,

  // Headings & Screen Titles
  heading: {
    xl: { fontFamily: sansFont, fontSize: 24, fontWeight: '700' as const, letterSpacing: -0.3 },
    lg: { fontFamily: sansFont, fontSize: 20, fontWeight: '700' as const, letterSpacing: -0.2 },
    md: { fontFamily: sansFont, fontSize: 18, fontWeight: '700' as const },
    sm: { fontFamily: sansFont, fontSize: 16, fontWeight: '600' as const },
    card: { fontFamily: sansFont, fontSize: 14, fontWeight: '700' as const },
  },

  // Display scale — unified to clean sans-serif
  display: {
    xl:   { fontFamily: sansFont, fontSize: 24, fontWeight: '700' as const, letterSpacing: -0.3 },
    lg:   { fontFamily: sansFont, fontSize: 20, fontWeight: '700' as const, letterSpacing: -0.2 },
    md:   { fontFamily: sansFont, fontSize: 14, fontWeight: '700' as const },
  },

  // Mono scale — all financial numbers, tabular amounts, uppercase badges
  monoPrimary: {
    hero:   { fontFamily: monoFont, fontSize: 28, fontWeight: '700' as const, letterSpacing: -0.5 },
    lg:     { fontFamily: monoFont, fontSize: 18, fontWeight: '700' as const },
    md:     { fontFamily: monoFont, fontSize: 14, fontWeight: '700' as const },
    sm:     { fontFamily: monoFont, fontSize: 12, fontWeight: '700' as const },
    label:  { fontFamily: monoFont, fontSize: 10, fontWeight: '700' as const, letterSpacing: 1.2, textTransform: 'uppercase' as const },
    tiny:   { fontFamily: monoFont, fontSize: 9,  fontWeight: '700' as const, letterSpacing: 1.0, textTransform: 'uppercase' as const },
  },

  // Sans scale — body text, descriptions, inputs
  body: {
    lg:   { fontFamily: sansFont, fontSize: 15, fontWeight: '400' as const, lineHeight: 22 },
    md:   { fontFamily: sansFont, fontSize: 13, fontWeight: '400' as const, lineHeight: 19 },
    sm:   { fontFamily: sansFont, fontSize: 11, fontWeight: '400' as const, lineHeight: 16 },
    bold: { fontFamily: sansFont, fontSize: 13, fontWeight: '600' as const },
  },
} as const;

