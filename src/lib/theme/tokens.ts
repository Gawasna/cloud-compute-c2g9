/**
 * CloudStock Design System Tokens — Calm Daylight Ledger
 * Unified tokens for Icons, Data Visualization, and Color Semantics
 */

export const THEME_COLORS = {
  // Brand / Accent (Enterprise Blue)
  brand: '#2563EB',
  brandHover: '#1D4ED8',
  brandLight: '#EFF6FF',
  brandBorder: '#BFDBFE',
  focusRing: '#60A5FA',

  // Semantic Status
  success: '#10B981',
  successText: '#047857',
  successLight: '#ECFDF5',
  successBorder: '#D1FAE5',

  warning: '#F59E0B',
  warningText: '#B45309',
  warningLight: '#FFFBEB',
  warningBorder: '#FEF3C7',

  danger: '#EF4444',
  dangerText: '#DC2626',
  dangerLight: '#FEF2F2',
  dangerBorder: '#FEE2E2',

  // Charts
  inbound: '#3B82F6',
  outbound: '#FB7185',
  chartGrid: '#E6EBF2',
  chartAxis: '#64748B',

  // Neutrals (Light-first, no harsh #0F172A dark chrome)
  textPrimary: '#1E293B',
  textSecondary: '#475569',
  textMuted: '#64748B',
  border: '#E6EBF2',
  borderStrong: '#CBD5E1',
  background: '#F6F8FB',
  surface: '#FFFFFF',
  surfaceMuted: '#F8FAFC',
} as const;

export const CHART_COLORS = {
  inbound: THEME_COLORS.inbound,
  outbound: THEME_COLORS.outbound,
  inStock: THEME_COLORS.success,
  lowStock: THEME_COLORS.warning,
  outOfStock: THEME_COLORS.danger,
} as const;

export const ICON_DEFAULTS = {
  size: 18,
  strokeWidth: 2,
  sizeSm: 15,
  sizeLg: 22,
} as const;
