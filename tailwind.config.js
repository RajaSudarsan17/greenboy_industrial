module.exports = {
  darkMode: ['class'],
  content: [
    './pages/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './app/**/*.{ts,tsx}',
    './src/**/*.{ts,tsx}',
  ],
  prefix: '',
  theme: {
    container: {
      center: true,
      padding: '2rem',
      screens: {
        '2xl': '1400px',
      },
    },
    extend: {
      colors: {
        border: 'var(--color-border)',
        input: 'var(--color-input)',
        ring: 'var(--color-ring)',
        background: 'var(--color-background)',
        foreground: 'var(--color-foreground)',
        surface: 'var(--color-surface)',
        primary: '#6ed536',
        'primary-foreground': '#FFFFFF',
        secondary: {
          DEFAULT: 'var(--color-secondary)',
          foreground: 'var(--color-secondary-foreground)',
        },
        destructive: {
          DEFAULT: 'var(--color-destructive)',
          foreground: 'var(--color-destructive-foreground)',
        },
        muted: {
          DEFAULT: 'var(--color-muted)',
          foreground: 'var(--color-muted-foreground)',
        },
        accent: {
          DEFAULT: 'var(--color-accent)',
          foreground: 'var(--color-accent-foreground)',
        },
        popover: {
          DEFAULT: 'var(--color-popover)',
          foreground: 'var(--color-popover-foreground)',
        },
        card: {
          DEFAULT: 'var(--color-card)',
          foreground: 'var(--color-card-foreground)',
        },
        success: {
          DEFAULT: 'var(--color-success)',
          foreground: 'var(--color-success-foreground)',
        },
        warning: {
          DEFAULT: 'var(--color-warning)',
          foreground: 'var(--color-warning-foreground)',
        },
        error: {
          DEFAULT: 'var(--color-error)',
          foreground: 'var(--color-error-foreground)',
        },
        trust: {
          DEFAULT: 'var(--color-trust)',
          foreground: 'var(--color-trust-foreground)',
        },
        urgent: {
          DEFAULT: 'var(--color-urgent)',
          foreground: 'var(--color-urgent-foreground)',
        },
        cta: {
          DEFAULT: '#6ed536',
          foreground: '#0b1d06',
        },
        action: {
          DEFAULT: 'var(--color-action)',
          foreground: 'var(--color-action-foreground)',
        },
        ink: 'rgb(var(--ink-rgb) / <alpha-value>)',
        canvas: 'rgb(var(--canvas-rgb) / <alpha-value>)',
        brand: 'rgb(var(--brand-rgb) / <alpha-value>)',
        thermal: 'rgb(var(--thermal-rgb) / <alpha-value>)',
        compliant: 'rgb(var(--compliant-rgb) / <alpha-value>)',
        'text-primary': 'var(--color-text-primary)',
        'text-secondary': 'var(--color-text-secondary)',
      },
      fontFamily: {
        headline: ['var(--font-instrument)', "'Instrument Serif'", 'serif'],
        body: ['var(--font-barlow)', "'Barlow'", 'sans-serif'],
        cta: ['var(--font-barlow)', "'Barlow'", 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
        heading: ['var(--font-instrument)', "'Instrument Serif'", 'serif'],
        sans: ['var(--font-barlow)', "'Barlow'", 'sans-serif'],
        instrument: ['var(--font-instrument)', "'Instrument Serif'", 'serif'],
        barlow: ['var(--font-barlow)', "'Barlow'", 'sans-serif'],
      },
      fontWeight: {
        headline: '700',
        'headline-medium': '600',
        'headline-normal': '400',
        body: '400',
        'body-semibold': '600',
        cta: '600',
        mono: '400',
        'mono-medium': '500',
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      boxShadow: {
        'elevation-sm': '0 2px 8px rgba(0, 0, 0, 0.1)',
        'elevation-md': '0 4px 16px rgba(0, 0, 0, 0.1)',
        'elevation-lg': '0 8px 32px rgba(0, 0, 0, 0.1)',
        card: '0 2px 8px rgba(0, 0, 0, 0.18)',
        elevated: '0 8px 28px rgba(0, 0, 0, 0.28)',
        'certification-glow': '0 0 20px rgba(110,213,54,0.3)',
      },
      spacing: {
        'grid-base': '8px',
        'grid-sm': '24px',
        'grid-md': '48px',
        'grid-lg': '96px',
      },
      transitionTimingFunction: {
        smooth: 'cubic-bezier(0.4, 0, 0.2, 1)',
      },
      keyframes: {
        'accordion-down': {
          from: { height: '0' },
          to: { height: 'var(--radix-accordion-content-height)' },
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to: { height: '0' },
        },
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
      },
    },
  },
  plugins: [],
};
