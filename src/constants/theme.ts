import { useThemeStore, ThemeMode } from '../stores/useThemeStore';

export const DarkThemeColors = {
  mode: 'dark' as const,
  primary: '#FFFFFF', // Blanco puro de acento
  primaryDark: '#E4E4E7',
  primaryLight: '#27272A',
  
  background: '#000000', // Negro puro
  surface: '#121214',    // Tarjeta oscura
  surfaceSecondary: '#242426', // Botón secundario / píldora
  surfaceElevated: '#1C1C1E',
  
  textPrimary: '#FFFFFF', // Blanco puro
  textSecondary: '#A1A1AA',
  textMuted: '#71717A',
  textInverse: '#000000', // Negro
  
  border: '#27272A',
  borderFocus: '#FFFFFF',
  
  // Macros
  calories: '#FFFFFF',
  protein: '#FF453A',
  carbs: '#30D158',
  fat: '#0A84FF',
  
  success: '#30D158',
  warning: '#F5BA13',
  danger: '#FF453A',
  info: '#0A84FF',

  // Píldoras
  pillActive: '#FFFFFF',
  pillActiveText: '#000000',
  pillInactive: '#1C1C1E',
  pillInactiveText: '#8E8E93',
};

export const LightThemeColors = {
  mode: 'light' as const,
  primary: '#000000', // Negro puro de acento
  primaryDark: '#27272A',
  primaryLight: '#F4F4F5',
  
  background: '#FFFFFF', // Blanco puro
  surface: '#F4F4F6',    // Tarjeta clara
  surfaceSecondary: '#E4E4E7', // Botón secundario / píldora
  surfaceElevated: '#FFFFFF',
  
  textPrimary: '#000000', // Negro puro
  textSecondary: '#52525B',
  textMuted: '#A1A1AA',
  textInverse: '#FFFFFF', // Blanco
  
  border: '#E4E4E7',
  borderFocus: '#000000',
  
  // Macros
  calories: '#000000',
  protein: '#DC2626',
  carbs: '#16A34A',
  fat: '#2563EB',
  
  success: '#16A34A',
  warning: '#D97706',
  danger: '#DC2626',
  info: '#2563EB',

  // Píldoras
  pillActive: '#000000',
  pillActiveText: '#FFFFFF',
  pillInactive: '#E4E4E7',
  pillInactiveText: '#71717A',
};

export type ThemeColorsType = typeof DarkThemeColors | typeof LightThemeColors;

export function getThemeColors(mode: ThemeMode): ThemeColorsType {
  return mode === 'light' ? LightThemeColors : DarkThemeColors;
}

export function useThemeColors(): ThemeColorsType {
  const themeMode = useThemeStore((state) => state.themeMode);
  return getThemeColors(themeMode);
}

// Retrocompatibilidad con componentes existentes
export const Colors = DarkThemeColors;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 40,
} as const;

export const Typography = {
  title: {
    fontSize: 24,
    fontWeight: '700' as const,
    color: Colors.textPrimary,
  },
  subtitle: {
    fontSize: 18,
    fontWeight: '600' as const,
    color: Colors.textPrimary,
  },
  body: {
    fontSize: 15,
    fontWeight: '400' as const,
    color: Colors.textPrimary,
  },
  bodySmall: {
    fontSize: 13,
    fontWeight: '400' as const,
    color: Colors.textSecondary,
  },
  caption: {
    fontSize: 11,
    fontWeight: '500' as const,
    color: Colors.textMuted,
  },
  button: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: Colors.textInverse,
  },
} as const;

export const BorderRadius = {
  sm: 6,
  md: 10,
  lg: 16,
  full: 9999,
} as const;
