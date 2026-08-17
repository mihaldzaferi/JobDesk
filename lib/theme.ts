export const colors = {
  primary: '#2563EB',
  primaryLight: '#DBEAFE',
  primaryDark: '#1D4ED8',
  success: '#16A34A',
  successLight: '#DCFCE7',
  warning: '#D97706',
  warningLight: '#FEF3C7',
  danger: '#DC2626',
  dangerLight: '#FEE2E2',
  neutral: {
    50: '#F8FAFC',
    100: '#F1F5F9',
    200: '#E2E8F0',
    300: '#CBD5E1',
    400: '#94A3B8',
    500: '#64748B',
    600: '#475569',
    700: '#334155',
    800: '#1E293B',
    900: '#0F172A',
  },
  white: '#FFFFFF',
  background: '#F8FAFC',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
};

export const typography = {
  h1: { fontSize: 28, fontWeight: '700' as const, color: colors.neutral[900] },
  h2: { fontSize: 22, fontWeight: '700' as const, color: colors.neutral[900] },
  h3: { fontSize: 18, fontWeight: '600' as const, color: colors.neutral[900] },
  body: { fontSize: 15, fontWeight: '400' as const, color: colors.neutral[700] },
  bodySmall: { fontSize: 13, fontWeight: '400' as const, color: colors.neutral[500] },
  label: { fontSize: 12, fontWeight: '600' as const, color: colors.neutral[500], textTransform: 'uppercase' as const, letterSpacing: 0.5 },
  caption: { fontSize: 11, fontWeight: '400' as const, color: colors.neutral[400] },
};
