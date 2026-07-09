import { useColorScheme } from 'react-native';
import { light, dark, appleColors, type ThemeColors } from './colors';
import { spacing, borderRadius, fontSize } from './spacing';

export interface Theme {
  colors: ThemeColors;
  isDark: boolean;
  spacing: typeof spacing;
  borderRadius: typeof borderRadius;
  fontSize: typeof fontSize;
  apple: typeof appleColors;
}

export function useTheme(): Theme {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  return {
    colors: isDark ? dark : light,
    isDark,
    spacing,
    borderRadius,
    fontSize,
    apple: appleColors,
  };
}
