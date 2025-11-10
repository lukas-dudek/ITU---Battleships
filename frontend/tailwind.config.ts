import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          ocean: '#0b1f3a',
          mint: '#64f3d5',
          coral: '#ff6b6b',
          sand: '#f3eacb',
        },
      },
    },
  },
  plugins: [],
} satisfies Config;
