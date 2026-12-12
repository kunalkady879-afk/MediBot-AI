/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          'Inter',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          'sans-serif',
        ],
      },
      colors: {
        brand: {
          bg: 'var(--bg-primary)',
          card: 'var(--bg-card)',
          accent: 'var(--accent-primary)',
          'accent-hover': 'var(--accent-primary-hover)',
          'accent-soft': 'var(--accent-secondary)',
          text: 'var(--text-primary)',
          muted: 'var(--text-secondary)',
          border: 'var(--border-color)',
        },
      },
      boxShadow: {
        subtle: '0 1px 2px 0 rgba(16, 27, 25, 0.04)',
        card: '0 2px 8px -2px rgba(16, 27, 25, 0.06)',
      },
    },
  },
  plugins: [],
};
