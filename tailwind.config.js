/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', '"Segoe UI"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'Menlo', 'Consolas', 'monospace'],
      },
      colors: {
        brand: {
          DEFAULT: '#7C3AED',
          hover: '#6D28D9',
          deep: '#4F46E5',
          purple: '#9333EA',
          soft: '#F5F3FF',
        },
        canvas: '#F8FAFC',
        ink: {
          DEFAULT: '#0F172A',
          secondary: '#334155',
          muted: '#64748B',
        },
        line: '#E2E8F0',
      },
    },
  },
  plugins: [],
};
