/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#2a1a12',
        peachPlaster: '#e9c9b0',
        peachMist: '#f1d6c1',
        wallTerra: '#cd9370',
        stoneTable: '#d6b297',
        rasp: '#b8343a',
        paper: '#fffaf5',
        midnight: '#101114',
        deepCharcoal: '#181A20',
        warmCream: '#fff8f2',
        electricOrange: '#b8343a',
        goldenAmber: '#f2a431',
        navy: {
          50: '#fdf7f2',
          100: '#f5e4d6',
          200: '#e9c9b0',
          500: '#8d5a3f',
          600: '#5c3623',
          700: '#3f2417',
          800: '#2a1a12',
          900: '#1f120c',
          950: '#140b07',
        },
        charcoal: {
          800: '#181A20',
          900: '#101114',
          950: '#090a0c',
        },
        saffron: {
          300: '#f1c592',
          400: '#f2a431',
          500: '#b8343a',
          600: '#9e282d',
        },
      },
      fontFamily: {
        sans: ['"Times New Roman"', 'Times', 'Georgia', 'serif'],
        display: ['"Times New Roman"', 'Times', 'Georgia', 'serif'],
        mono: ['"Times New Roman"', 'Times', 'Georgia', 'serif'],
        serif: ['"Times New Roman"', 'Times', 'Georgia', 'serif'],
      },
      boxShadow: {
        soft: '0 4px 20px -2px rgba(15, 23, 42, 0.06), 0 2px 6px -1px rgba(15, 23, 42, 0.04)',
        glow: '0 0 24px -4px rgba(249, 115, 22, 0.35)',
      },
    },
  },
  plugins: [],
};
