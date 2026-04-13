/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  safelist: [
    // Dynamic tab colors used in navigation
    {
      pattern: /border-(blue|teal|emerald|indigo|purple)-(200|500|600)/,
    },
    {
      pattern: /text-(blue|teal|emerald|indigo|purple|amber|red|rose|green)-(400|500|600|700)/,
    },
    {
      pattern: /bg-(blue|teal|emerald|indigo|purple|amber|red|rose|green)-(50|100|500|600)/,
      variants: ['hover'],
    },
    {
      pattern: /ring-(blue|teal|emerald|indigo|purple|rose)-(400)/,
    },
    {
      pattern: /shadow-(blue|teal|emerald|indigo|purple)-(600)/,
    },
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}
