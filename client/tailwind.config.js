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
        earthy: {
          linen: '#FAF7F2', // Warm linen cream
          clay: '#C08261',  // Warm terra-cotta clay
          sand: '#E2DDD5',  // Warm sand grey border
          dark: '#161914',  // Warm deep forest dark
          sage: '#A9B388',  // Soft sage green accent
          moss: '#5F6F52',  // Dark moss green primary
          bark: '#2C2520',  // Warm bark charcoal text
          ivory: '#E5E0D8', // Warm soft white text
          shadow: '#22261E' // Dark panel backdrop
        }
      }
    },
  },
  plugins: [],
}

