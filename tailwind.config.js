/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,jsx}',
    './components/**/*.{js,jsx}',
  ],
  theme: {
    extend: {
      colors: {
        bg: '#08090d',
        card: '#0f1117',
        border: '#1c1f2e',
      },
    },
  },
  plugins: [],
};
