/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./apps/platform/src/**/*.{html,ts}'],

  // Disable Tailwind's CSS reset to avoid conflicts with PrimeNG's base styles
  corePlugins: {
    preflight: false,
  },

  theme: {
    extend: {
      colors: {
        // ── Navy (sidebar, primary background) ───────────────────────────────
        navy: {
          DEFAULT: 'var(--color-navy)',
          mid:     'var(--color-navy-mid)',
          light:   'var(--color-navy-light)',
        },
        // ── Brand accent (TBC teal-blue) ──────────────────────────────────────
        brand: {
          DEFAULT: 'var(--color-brand)',
          dark:    'var(--color-brand-dark)',
          light:   'var(--color-brand-light)',
        },
        // ── Accent (lighter TBC teal) ─────────────────────────────────────────
        accent: {
          DEFAULT: 'var(--color-accent)',
          mid:     'var(--color-accent-mid)',
        },
        success: {
          DEFAULT: 'var(--color-success)',
          light:   'var(--color-success-light)',
        },
        danger: {
          DEFAULT: 'var(--color-danger)',
          light:   'var(--color-danger-light)',
        },
        warning: {
          DEFAULT: 'var(--color-warning)',
          light:   'var(--color-warning-light)',
        },
        surface: 'var(--color-surface)',
        muted:   'var(--color-muted)',
        border:  'var(--color-border)',
        bg:      'var(--color-bg)',
        text:    'var(--color-text)',
      },

      fontFamily: {
        mono: ['"Courier New"', 'Courier', 'monospace'],
      },
    },
  },

  plugins: [],
};
