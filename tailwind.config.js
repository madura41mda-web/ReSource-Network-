/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: '#08090A', 900: '#08090A', 800: '#0F1112', 700: '#16191B', 600: '#1F2326', 500: '#2A3034' },
        pop: { DEFAULT: '#C8FF2E', soft: '#DBFF7A', deep: '#9BCC12' },
        coral: { DEFAULT: '#FF5B3A', soft: '#FF8A70' },
        sky: { DEFAULT: '#4FE0F0', soft: '#9AF0F8' },
        bone: { DEFAULT: '#F2F0EA', muted: '#A7A9A6', dim: '#6B6F6D' },
        forest: {
          DEFAULT: '#0B100E',
          950: '#070A09',
          900: '#0B100E',
          850: '#101714',
          800: '#151E1A',
          700: '#1D2923',
          600: '#26362E',
        },
        ivory: {
          DEFAULT: '#EFE8D8',
          muted: '#B5AE9E',
          dim: '#7D786C',
        },
        amber: {
          DEFAULT: '#F0B43C',
          soft: '#F5C96B',
          deep: '#C68D1F',
        },
        terracotta: {
          DEFAULT: '#E0653A',
          soft: '#EC8560',
          deep: '#B64924',
        },
        sage: {
          DEFAULT: '#8FB996',
          soft: '#AFD0B5',
          deep: '#5F8B67',
        },
        slate: {
          blue: '#7FA6B5',
        },
        mutedblue: {
          DEFAULT: '#7FA6B5',
          soft: '#9EC0CD',
        }
      },
      fontFamily: {
        display: ['Fraunces', 'Georgia', 'serif'],
        sans: ['"Hanken Grotesk"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        'glow-amber': '0 0 40px -10px rgba(240, 180, 60, 0.25)',
        'glow-sage': '0 0 40px -10px rgba(143, 185, 150, 0.22)',
        'card': '0 16px 40px -16px rgba(0, 0, 0, 0.65), inset 0 1px 0 0 rgba(239, 232, 216, 0.06)',
      },
    },
  },
  plugins: [],
}
