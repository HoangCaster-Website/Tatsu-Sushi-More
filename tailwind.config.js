/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './impressum.html',
    './datenschutz.html',
    './src/**/*.{js,html,css}',
  ],
  theme: {
    extend: {
      colors: {
        'tatsu-red': '#A71930',
        'tatsu-burgundy': '#711827',
        'tatsu-charcoal': '#141414',
        'tatsu-obsidian': '#0E0E0E',
        'tatsu-cream': '#F7F2E9',
        'tatsu-gold': '#C8A76B',
        'tatsu-gold-light': '#DFC492',
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['Manrope', 'system-ui', '-apple-system', 'sans-serif'],
        jp: ['"Shippori Mincho"', '"Cormorant Garamond"', 'serif'],
      },
      boxShadow: {
        'luxury': '0 20px 50px -15px rgba(20, 20, 20, 0.25)',
        'luxury-gold': '0 10px 35px -10px rgba(200, 167, 107, 0.28)',
      },
    },
  },
  plugins: [],
};
