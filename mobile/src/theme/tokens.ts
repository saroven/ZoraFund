/**
 * ZoraFund design tokens — single source of truth for shape and spacing.
 *
 * House style is neobrutalist: sharp corners everywhere (`radii.sharp`),
 * with `radii.circle` reserved for true dots/circular elements
 * (PIN dots, avatars, shutter buttons). `boxShadow`/`elevation` stay off
 * except toast and dropdown surfaces (see M1 audit).
 */
export const radii = {
  sharp: 2,
  sm: 4,
  md: 6,
  pill: 999,
  circle: 999,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
} as const;

export const borderWidth = {
  hairline: 1,
  regular: 1.5,
  heavy: 2,
} as const;

export const layoutTokens = {
  minTouchTarget: 44,
} as const;

export type Radii = typeof radii;
export type Spacing = typeof spacing;
export type BorderWidth = typeof borderWidth;
export type LayoutTokens = typeof layoutTokens;
