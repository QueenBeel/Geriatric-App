export const colors = {
  // Surfaces & backgrounds (light, high-contrast for older adults)
  background: '#F7F9FB',
  surface: '#FFFFFF',
  surfaceMuted: '#EDF2F7',
  border: '#CBD5E1',
  borderFocus: '#0F766E',

  // Text
  textPrimary: '#0F172A', // Deep navy
  textSecondary: '#334155',
  textMuted: '#475569',
  textOnPrimary: '#FFFFFF',
  textOnDanger: '#FFFFFF',

  // Brand / Primary actions (Teal)
  primary: '#0F766E',
  primaryPressed: '#115E59',
  primarySoft: '#CCFBF1',

  // Emergency / Danger (Red reserved for emergencies and important errors)
  danger: '#B91C1C',
  dangerPressed: '#991B1B',
  dangerSoft: '#FEE2E2',
  dangerBorder: '#FCA5A5',
  sosRed: '#EF4444',
  sosRedPressed: '#DC2626',
  sosHalo: '#FECACA',

  // Semantic accents
  info: '#1D4ED8',
  infoSoft: '#DBEAFE',
  success: '#15803D',
  successSoft: '#DCFCE7',
  warning: '#B45309',
  warningSoft: '#FEF3C7',
} as const;

export const typography = {
  // Target 18-20 for body text, generous line heights, supports system font scaling
  titleLarge: 30,
  title: 24,
  heading: 21,
  bodyLarge: 20,
  body: 18,
  label: 17,
  caption: 16,
} as const;

export const spacing = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 20,
  xl: 28,
  xxl: 36,
} as const;

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  full: 999,
} as const;

export const touchTargets = {
  min: 48,
  primaryButton: 56,
  actionRow: 76,
} as const;

export const theme = {
  colors,
  typography,
  spacing,
  radii,
  touchTargets,
} as const;
