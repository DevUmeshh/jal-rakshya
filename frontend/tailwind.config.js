/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['"IBM Plex Sans"', '"Noto Sans Devanagari"', 'system-ui', 'sans-serif'],
      },
      colors: {
        river: {
          DEFAULT: 'var(--color-river)',
          hover: 'var(--color-river-hover)',
          tint: 'var(--color-river-tint)',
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
        sm: '4px',
        DEFAULT: '4px',
        md: '6px',
      },
    },
  },
  plugins: [],
};
