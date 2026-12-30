/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter"', '"Noto Sans Devanagari"', 'system-ui', 'sans-serif'],
      },
      colors: {
        river: {
          DEFAULT: 'var(--color-river)',
          hover: 'var(--color-river-hover)',
          tint: 'var(--color-river-tint)',
        },
        aqua: {
          DEFAULT: 'var(--color-aqua)',
          tint: 'var(--color-aqua-tint)',
        },
        canvas: 'var(--color-canvas)',
        surface: 'var(--color-surface)',
        subtle: 'var(--color-subtle)',
        line: 'var(--color-line)',
        ink: 'var(--color-ink)',
        muted: 'var(--color-muted)',
        safe: {
          DEFAULT: 'var(--color-safe)',
          bg: 'var(--color-safe-bg)',
        },
        warning: {
          DEFAULT: 'var(--color-warning)',
          bg: 'var(--color-warning-bg)',
        },
        critical: {
          DEFAULT: 'var(--color-critical)',
          bg: 'var(--color-critical-bg)',
        },
      },
      borderRadius: {
        sm: '8px',
        DEFAULT: '12px',
        md: '12px',
        lg: '12px',
        xl: '12px',
      },
      boxShadow: {
        soft: '0 1px 2px rgba(16, 42, 55, 0.05), 0 4px 16px rgba(16, 42, 55, 0.04)',
        card: '0 2px 8px rgba(16, 42, 55, 0.06)',
      },
      transitionDuration: {
        DEFAULT: '180ms',
      },
    },
  },
  plugins: [],
};
