/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        apple: {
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
        },
      },
      fontFamily: {
        sans: ['system-ui', '-apple-system', 'Helvetica Neue', 'sans-serif'],
        rounded: ['ui-rounded', 'SF Pro Rounded', 'sans-serif'],
        mono: ['ui-monospace', 'SF Mono', 'monospace'],
      },
      borderRadius: {
        apple: '10',
        'apple-xl': '16',
      },
    },
  },
  plugins: [],
};
