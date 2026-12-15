export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
            fontSize: {
        xl: ['clamp(1.0625rem, 0.95rem + 0.6vw, 1.25rem)', { lineHeight: '1.5' }],
        '2xl': ['clamp(1.25rem, 1.05rem + 0.9vw, 1.5rem)', { lineHeight: '1.25' }],
        '3xl': ['clamp(1.5rem, 1.2rem + 1.4vw, 1.875rem)', { lineHeight: '1.2' }],
        '4xl': ['clamp(1.75rem, 1.3rem + 2vw, 2.25rem)', { lineHeight: '1.15' }],
        '5xl': ['clamp(2rem, 1.4rem + 2.8vw, 3rem)', { lineHeight: '1.1' }],
        '6xl': ['clamp(2.25rem, 1.5rem + 3.6vw, 3.75rem)', { lineHeight: '1.05' }],
      },
      fontFamily: { sans: ['Manrope', 'system-ui', 'sans-serif'], serif: ['"Cormorant Garamond"', 'Georgia', 'serif'] },
      colors: {
        ink: { 950: '#120E08', 900: '#1E1A10', 800: '#2A2417', 700: '#3B3322', 600: '#554A36' },
        ivory: {
          DEFAULT: 'rgb(var(--ivory) / <alpha-value>)',
          100: 'rgb(var(--ivory-100) / <alpha-value>)',
          200: 'rgb(var(--ivory-200) / <alpha-value>)',
        },
        paper: 'rgb(var(--paper) / <alpha-value>)',
        fg: 'rgb(var(--fg) / <alpha-value>)',
        cream: '#F6E9DC',
        accent: 'rgb(var(--accent) / <alpha-value>)',
        slate2: {
          400: 'rgb(var(--slate2-400) / <alpha-value>)',
          500: 'rgb(var(--slate2-500) / <alpha-value>)',
          700: 'rgb(var(--slate2-700) / <alpha-value>)',
        },
        gold: { 300: '#F1D3AE', 400: '#E8BF8C', 500: '#D9A566', 600: 'rgb(var(--gold-600) / <alpha-value>)' },
        wine: { 500: '#8A2F2F', 600: '#7A2727', 700: '#5E1D1D' },
        ok: '#1F7A55',
        warn: '#9A5B10',
        bad: '#B23A34',
        okfg: 'rgb(var(--okfg) / <alpha-value>)',
        warnfg: 'rgb(var(--warnfg) / <alpha-value>)',
        badfg: 'rgb(var(--badfg) / <alpha-value>)',
      },
      borderRadius: { xl2: '1.25rem', xl3: '1.75rem' },
      boxShadow: {
        soft: '0 1px 2px rgba(60,32,16,.05), 0 10px 28px -10px rgba(60,32,16,.18)',
        lift: '0 2px 4px rgba(60,32,16,.08), 0 28px 48px -18px rgba(60,32,16,.38)',
        wine: '0 14px 28px -10px rgba(122,39,39,.55)',
      },
      keyframes: {
        shimmer: { '100%': { transform: 'translateX(100%)' } },
        bob: { '0%,100%': { transform: 'translateY(-3px)' }, '50%': { transform: 'translateY(-6px)' } },
      },
      animation: { shimmer: 'shimmer 1.6s infinite', bob: 'bob 1.6s ease-in-out infinite' },
    },
  },
  plugins: [],
}
