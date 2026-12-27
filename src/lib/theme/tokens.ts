/**
 * CloudStock Design System Tokens — Nordic Mineral & Deep Petrol (Direction C v2)
 * Unified tokens for Icons, Data Visualization, and Color Semantics
 */

export const THEME_COLORS = {
  // Brand / Accent (Petrol Teal)
  brand: '#0F6A73',
  brandHover: '#0B5259',
  brandLight: '#E3F1F2',
  brandBorder: '#A9D2D6',
  focusRing: '#148590',

  // Showcase Surface (Deep Petrol — /login right panel & brand anchors)
  showcase: '#114B54',
  showcaseText: '#F4F8F9',
  showcaseTextSecondary: '#B8D6DA',
  showcaseCard: '#185E69',
  showcaseCardBorder: '#2A7682',

  // Semantic Status
  success: '#15803D',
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
  inbound: '#0F6A73',
  outbound: '#D97706',
  chartGrid: '#CDD9DC',
  chartAxis: '#5E747A',

  // Neutrals (Nordic Mineral)
  textPrimary: '#13262A',
  textSecondary: '#3B5258',
  textMuted: '#5E747A',
  border: '#CDD9DC',
  borderStrong: '#A7BCC2',
  background: '#F0F4F5',
  rail: '#E0E8EA',
  railBorder: '#C4D2D6',
  surface: '#FFFFFF',
  surfaceMuted: '#E8EFF1',
} as const;

export const CHART_COLORS = {
  inbound: '#0F6A73',
  outbound: '#D97706',
  inStock: '#15803D',
  lowStock: '#D97706',
  outOfStock: '#DC2626',
} as const;

export const ICON_DEFAULTS = {
  size: 18,
  strokeWidth: 2,
  sizeSm: 15,
  sizeLg: 22,
} as const;
