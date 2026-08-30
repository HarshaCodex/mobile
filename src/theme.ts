import { useColorScheme } from 'react-native';

const palette = {
  green: '#16A34A',
  greenSoft: '#DCFCE7',
  amber: '#D97706',
  amberSoft: '#FEF3C7',
  blue: '#2563EB',
  blueSoft: '#DBEAFE',
  red: '#DC2626',
};

const light = {
  ...palette,
  bg: '#F6F7F9',
  surface: '#FFFFFF',
  surfaceAlt: '#F1F3F5',
  border: '#E4E7EB',
  text: '#111827',
  textMuted: '#6B7280',
  textFaint: '#9CA3AF',
  accentSoftText: '#065F46',
};

const dark = {
  ...palette,
  greenSoft: '#14351F',
  amberSoft: '#3A2A08',
  blueSoft: '#152647',
  bg: '#0B0D10',
  surface: '#15181D',
  surfaceAlt: '#1D2127',
  border: '#272C34',
  text: '#F3F4F6',
  textMuted: '#9BA3AF',
  textFaint: '#6B7280',
  accentSoftText: '#6EE7A8',
};

export type Theme = typeof light;

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
}

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 8, md: 12, lg: 16, pill: 999 } as const;
