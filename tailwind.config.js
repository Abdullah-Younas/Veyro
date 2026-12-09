/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{html,js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Dark minimalist base with warm neutral accents.
        ink: {
          950: '#0f0e0d',
          900: '#161513',
          800: '#1d1b19',
          700: '#2a2724',
          600: '#3a3631',
        },
        sand: {
          100: '#ece7df',
          300: '#cfc7ba',
          500: '#9b9487',
          700: '#6b655b',
        },
        status: {
          eligible: '#6fbf8b',
          restricted: '#d9776b',
          uncertain: '#d7b45e',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'Segoe UI', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
