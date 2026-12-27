/**
 * CloudStock Design System Tokens — Dusk Indigo & Slate Paper (P2)
 * Unified tokens for Icons, Data Visualization, and Color Semantics
 */

export const THEME_COLORS = {
  // Brand / Accent (Dusk Indigo)
  brand: '#4C3FB8',
  brandHover: '#3B3096',
  brandLight: '#EEF0FC',
  brandBorder: '#C7CCF4',
  focusRing: '#6358D4',

  // Showcase Surface (Dusk Indigo — /login right panel & brand anchors)
  showcase: '#23204A',
  showcaseText: '#F6F7FB',
  showcaseTextSecondary: '#C4C8E2',
  showcaseCard: '#2E2A5E',
  showcaseCardBorder: '#433E7E',

  // Semantic Status
  success: '#0F766E',
  successText: '#0F6E4A',
  successLight: '#E8F7F0',
  successBorder: '#B4E3CE',

  warning: '#D97706',
  warningText: '#9A5508',
  warningLight: '#FEF6E6',
  warningBorder: '#F6DB9E',

  danger: '#DC2626',
  dangerText: '#B91C1C',
  dangerLight: '#FEEEEE',
  dangerBorder: '#F8C9C9',

  // Charts
  inbound: '#4C3FB8',
  outbound: '#D97706',
  chartGrid: '#D9DDE9',
  chartAxis: '#68708A',

  // Neutrals (Slate Paper — 3-tier surfaces)
  textPrimary: '#181B2C',
  textSecondary: '#474D66',
  textMuted: '#68708A',
  border: '#D9DDE9',
  borderStrong: '#BAC1D6',
  background: '#F4F5F8',
  rail: '#E7E9F1',
  railBorder: '#CFD4E3',
  railHover: '#DCE0EC',
  surface: '#FFFFFF',
  surfaceMuted: '#ECEEF5',
} as const;

export const CHART_COLORS = {
  inbound: '#4C3FB8',
  outbound: '#D97706',
  inStock: '#0F766E',
  lowStock: '#D97706',
  outOfStock: '#DC2626',
} as const;

export const ICON_DEFAULTS = {
  size: 18,
  strokeWidth: 2,
  sizeSm: 15,
  sizeLg: 22,
} as const;
