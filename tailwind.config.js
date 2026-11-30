/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: 'var(--bg)',
        surface: 'var(--surface)',
        text: {
          DEFAULT: 'var(--text)',
          2: 'var(--text-2)',
          3: 'var(--text-3)',
        },
        line: {
          DEFAULT: 'var(--line)',
          soft: 'var(--line-soft)',
        },
        accent: {
          DEFAULT: 'var(--accent)',
          hover: 'var(--accent-hover)',
          soft: 'var(--accent-soft)',
        },
        danger: 'var(--danger)',
        notice: {
          bg: 'var(--notice-bg)',
          line: 'var(--notice-line)',
        },
      },
      borderRadius: {
        card: 'var(--r-card)',
        input: 'var(--r-input)',
        btn: 'var(--r-btn)',
        pill: 'var(--r-pill)',
        modal: 'var(--r-modal)',
      },
      boxShadow: {
        'sh-1': 'var(--sh-1)',
        'sh-2': 'var(--sh-2)',
      },
      fontFamily: {
        sans: ['Figtree', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      fontSize: {
        xs: ['0.875rem', { lineHeight: '1.25rem' }],  // 14px (never below 14px)
        sm: ['0.9375rem', { lineHeight: '1.5rem' }],  // 15px secondary text
        base: ['1.0625rem', { lineHeight: '1.65rem' }], // 17px body text
        lg: ['1.1875rem', { lineHeight: '1.75rem' }],  // 19px
        xl: ['1.375rem', { lineHeight: '1.85rem' }],  // 22px
        '2xl': ['1.75rem', { lineHeight: '2.2rem' }],  // 28px
        '3xl': ['2.25rem', { lineHeight: '2.6rem' }],  // 36px
        '4xl': ['2.75rem', { lineHeight: '3rem' }],  // 44px
        '5xl': ['3.5rem', { lineHeight: '3.7rem' }],  // 56px
      },
      maxWidth: {
        content: 'var(--maxw)',
        page: '1280px',
      },
      transitionTimingFunction: {
        DEFAULT: 'var(--ease)',
      },
      transitionDuration: {
        t: 'var(--t)',
      },
    },
  },
  plugins: [],
}
