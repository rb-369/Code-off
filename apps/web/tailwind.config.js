/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        paper: {
          DEFAULT: 'var(--color-paper)',
          2: 'var(--color-paper-2)',
          3: 'var(--color-paper-3)',
          subtle: 'var(--color-paper-subtle)',
        },
        ink: {
          DEFAULT: 'var(--color-ink)',
          2: 'var(--color-ink-2)',
          muted: 'var(--color-muted)',
        },
        rule: {
          DEFAULT: 'var(--color-rule)',
          2: 'var(--color-rule-2)',
        },
        accent: {
          DEFAULT: 'var(--color-accent)',
          hover: 'var(--color-accent-hover)',
          ink: 'var(--color-accent-ink)',
          soft: 'var(--color-accent-soft)',
        },
        accent2: {
          DEFAULT: 'var(--color-accent-2)',
          hover: 'var(--color-accent-2-hover)',
          ink: 'var(--color-accent-2-ink)',
          soft: 'var(--color-accent-2-soft)',
        },
        player: {
          DEFAULT: 'var(--color-player)',
          soft: 'var(--color-player-soft)',
        },
        rival: {
          DEFAULT: 'var(--color-rival)',
          soft: 'var(--color-rival-soft)',
        },
        trophy: 'var(--color-trophy-gold)',
        focus: 'var(--color-focus)',
        status: {
          success: 'var(--color-success)',
          error: 'var(--color-error)',
          warning: 'var(--color-warning)',
        },
      },
      fontFamily: {
        sans: ['var(--font-body)'],
        display: ['var(--font-display)'],
        outlier: ['var(--font-outlier)'],
        mono: ['var(--font-mono)'],
      },
      borderRadius: {
        card: 'var(--radius-card)',
        pill: 'var(--radius-pill)',
        sm: 'var(--radius-sm)',
      },
      boxShadow: {
        card: 'var(--shadow-card)',
        btn: 'var(--shadow-btn)',
        secondary: 'var(--shadow-secondary)',
        hud: 'var(--shadow-hud)',
        elevated: 'var(--shadow-elevated)',
      },
    },
  },
  plugins: [],
};