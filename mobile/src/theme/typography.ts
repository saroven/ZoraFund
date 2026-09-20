import { Platform, TextStyle } from 'react-native';

/**
 * ZoraFund Typography System — Unified Design Tokens:
 *   sans  → display titles, screen headers, card names, body copy
 *   mono  → financial figures, percentages, uppercase status pills & badges
 */

const sansFont = Platform.select({ ios: 'System', android: 'sans-serif', default: 'sans-serif' });
const monoFont = Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' });
const tabularNums: TextStyle['fontVariant'] = ['tabular-nums'];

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

  // Display scale — authoritative high-kerning sans-serif
  display: {
    hero: { fontFamily: sansFont, fontSize: 34, fontWeight: '700' as const, letterSpacing: -0.8, fontVariant: tabularNums },
    xl:   { fontFamily: sansFont, fontSize: 24, fontWeight: '700' as const, letterSpacing: -0.4 },
    lg:   { fontFamily: sansFont, fontSize: 20, fontWeight: '700' as const, letterSpacing: -0.3 },
    md:   { fontFamily: sansFont, fontSize: 16, fontWeight: '600' as const, letterSpacing: -0.2 },
  },

  // Tabular scale — for balances, amounts, and ledger values
  tabular: {
    hero: { fontFamily: sansFont, fontSize: 32, fontWeight: '700' as const, letterSpacing: -0.6, fontVariant: tabularNums },
    lg:   { fontFamily: sansFont, fontSize: 20, fontWeight: '600' as const, letterSpacing: -0.3, fontVariant: tabularNums },
    md:   { fontFamily: sansFont, fontSize: 15, fontWeight: '600' as const, fontVariant: tabularNums },
    sm:   { fontFamily: sansFont, fontSize: 13, fontWeight: '500' as const, fontVariant: tabularNums },
  },

  // Primary numbers scale (standardized to tabular sans for natural symbol spacing)
  monoPrimary: {
    hero:   { fontFamily: sansFont, fontSize: 32, fontWeight: '700' as const, letterSpacing: -0.6, fontVariant: tabularNums },
    lg:     { fontFamily: sansFont, fontSize: 18, fontWeight: '600' as const, fontVariant: tabularNums },
    md:     { fontFamily: sansFont, fontSize: 14, fontWeight: '600' as const, fontVariant: tabularNums },
    sm:     { fontFamily: sansFont, fontSize: 12, fontWeight: '600' as const, fontVariant: tabularNums },
    label:  { fontFamily: sansFont, fontSize: 10, fontWeight: '600' as const, letterSpacing: 0.8, textTransform: 'uppercase' as const },
    tiny:   { fontFamily: sansFont, fontSize: 9,  fontWeight: '600' as const, letterSpacing: 0.6, textTransform: 'uppercase' as const },
  },

  // Monospace strictly for raw tags/codes/hashes
  monoScale: {
    tag:   { fontFamily: monoFont, fontSize: 10, fontWeight: '600' as const, letterSpacing: 0.5 },
    code:  { fontFamily: monoFont, fontSize: 11, fontWeight: '400' as const },
  },

  // Sans scale — body text, descriptions, inputs
  body: {
    lg:   { fontFamily: sansFont, fontSize: 15, fontWeight: '400' as const, lineHeight: 22 },
    md:   { fontFamily: sansFont, fontSize: 13, fontWeight: '400' as const, lineHeight: 19 },
    sm:   { fontFamily: sansFont, fontSize: 11, fontWeight: '400' as const, lineHeight: 16 },
    xs:   { fontFamily: sansFont, fontSize: 10, fontWeight: '400' as const, lineHeight: 14 },
    bold: { fontFamily: sansFont, fontSize: 13, fontWeight: '600' as const },
  },
} as const;

