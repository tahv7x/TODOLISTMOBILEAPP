export const appleColors = {
  blue: '#007AFF',
  brown: '#A2845E',
  cyan: '#32ADE6',
  green: '#34C759',
  indigo: '#5856D6',
  mint: '#00C7BE',
  orange: '#FF9500',
  pink: '#FF2D55',
  purple: '#AF52DE',
  red: '#FF3B30',
  teal: '#00C7BE',
  yellow: '#FFCC00',
  gray: {
    1: '#8E8E93',
    2: '#AEAEB2',
    3: '#C7C7CC',
    4: '#D1D1D6',
    5: '#E5E5EA',
    6: '#F2F2F7',
  },
} as const;

export const light = {
  background: '#F2F2F7',
  surface: '#FFFFFF',
  surfaceSecondary: '#F2F2F7',
  text: '#000000',
  textSecondary: '#8E8E93',
  tint: appleColors.blue,
  separator: '#C6C6C8',
  tabBar: 'rgba(255, 255, 255, 0.85)',
  tabBarBorder: 'rgba(60, 60, 67, 0.08)',
  glass: 'rgba(255, 255, 255, 0.7)',
  glassBorder: 'rgba(255, 255, 255, 0.3)',
  overlay: 'rgba(0, 0, 0, 0.4)',
};

export const dark = {
  background: '#000000',
  surface: '#1C1C1E',
  surfaceSecondary: '#2C2C2E',
  text: '#FFFFFF',
  textSecondary: '#8E8E93',
  tint: appleColors.blue,
  separator: '#38383A',
  tabBar: 'rgba(0, 0, 0, 0.85)',
  tabBarBorder: 'rgba(255, 255, 255, 0.08)',
  glass: 'rgba(0, 0, 0, 0.7)',
  glassBorder: 'rgba(255, 255, 255, 0.1)',
  overlay: 'rgba(0, 0, 0, 0.6)',
};

export type ThemeColors = typeof light;
