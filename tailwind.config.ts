import type { Config } from 'tailwindcss';
export default {
  darkMode: 'class',
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: { serif: ['Georgia', 'serif'], sans: ['system-ui', 'sans-serif'] },
      colors: { ink: '#1a2332', accent: '#1e4d6b' },
    },
  },
  plugins: [],
} satisfies Config;
