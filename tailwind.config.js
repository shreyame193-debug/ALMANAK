/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Dark Academia: Espresso / Walnut — primary action color
        forest: {
          50: '#F9F5F2',
          100: '#EDE4DC',
          200: '#D9C8B5',
          300: '#BEA48A',
          400: '#9C7D5E',
          500: '#7D5F42',
          600: '#5E4330',
          700: '#442E1E',
          800: '#2C1810', // Primary — deep espresso
          900: '#1E0F08',
          950: '#100804',
        },
        // Parchment / Tan — borders, secondary surfaces
        sage: {
          50: '#FDFAF7',
          100: '#F5EEE5',
          200: '#E8DCC8',
          300: '#D6C5A8',
          400: '#C4B08C', // Secondary parchment
          500: '#A89570',
          600: '#8B7345',
          700: '#6B5735',
        },
        // Antique Cream — backgrounds
        ivory: {
          50: '#FEFDFB',
          100: '#F4EDE4', // Page background
          200: '#EAE0D2',
          300: '#DDD0BD',
          400: '#CDBDA5',
        },
        // Burnished / Antique Gold — accent
        gold: {
          50: '#FDF8EE',
          100: '#F7ECCD',
          200: '#EFDA9C',
          300: '#E4C26A',
          400: '#C4983A', // Antique brass
          500: '#A67D20',
          600: '#856318',
          700: '#644A12',
        },
        // Dark Umber — text
        charcoal: {
          50: '#F7F4F2',
          100: '#E8E2DB',
          200: '#CDC2B5',
          300: '#AA9B8A',
          400: '#7D6C59',
          500: '#574838',
          600: '#40332A',
          700: '#31261E',
          800: '#1E1410', // Text — dark umber
          900: '#140D08',
          950: '#0A0604',
        },
        // Burgundy / Wine — accent for badges, alerts
        burgundy: {
          50: '#FDF5F6',
          100: '#F5E0E3',
          200: '#E8BDC3',
          300: '#D4909A',
          400: '#A85C6B',
          500: '#7D3645',
          600: '#6B2D3E',
          700: '#521F2E',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        editorial: ['Lora', 'Georgia', 'serif'],
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', 'Fira Code', 'Consolas', 'monospace'],
      },
      boxShadow: {
        'book': '0 10px 25px -5px rgba(44, 24, 16, 0.18), 0 8px 10px -6px rgba(44, 24, 16, 0.12)',
        'book-hover': '0 20px 30px -10px rgba(44, 24, 16, 0.28), 0 10px 15px -5px rgba(44, 24, 16, 0.14)',
        'card-subtle': '0 2px 10px rgba(44, 24, 16, 0.06), 0 1px 3px rgba(44, 24, 16, 0.08)',
        'warm': '0 4px 14px rgba(44, 24, 16, 0.10)',
        'inner-spine': 'inset 4px 0 8px -3px rgba(44, 24, 16, 0.25)',
      },
      backgroundImage: {
        'paper-grain': "url(\"data:image/svg+xml,%3Csvg width='60' height='60' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='0.65' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='60' height='60' filter='url(%23n)' opacity='0.03'/%3E%3C/svg%3E\")",
      },
    },
  },
  plugins: [],
}
