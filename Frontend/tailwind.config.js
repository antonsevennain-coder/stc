/** @type {import('tailwindcss').Config} */

// Token warna STC.
// - brand   : identitas STC (layar login, chrome modul pasien). Dulu tersebar sebagai teal/indigo.
// - actor   : warna identitas tiap aktor. Ubah di sini, bukan di komponen.
// - semantic: makna status, dipakai lintas modul (aman/waspada/bahaya/info).
const brand = {
  50: '#f0fdfa',
  100: '#ccfbf1',
  200: '#99f6e4',
  300: '#5eead4',
  400: '#2dd4bf',
  500: '#14b8a6',
  600: '#0d9488',
  700: '#0f766e',
  800: '#115e59',
  900: '#134e4a',
};

export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  safelist: [
    // Dynamic tab colors used in navigation
    {
      pattern: /border-(blue|teal|emerald|indigo|purple|brand)-(200|500|600)/,
    },
    {
      pattern: /text-(blue|teal|emerald|indigo|purple|amber|red|rose|green|brand)-(400|500|600|700)/,
    },
    {
      pattern: /bg-(blue|teal|emerald|indigo|purple|amber|red|rose|green|brand)-(50|100|500|600)/,
      variants: ['hover'],
    },
    {
      pattern: /ring-(blue|teal|emerald|indigo|purple|rose|brand)-(400)/,
    },
    {
      pattern: /shadow-(blue|teal|emerald|indigo|purple|brand)-(600)/,
    },
  ],
  theme: {
    extend: {
      colors: {
        brand,
        actor: {
          rs: '#2563eb',        // blue-600
          puskesmas: '#0d9488', // teal-600
          kader: '#059669',     // emerald-600
          pasien: brand[600],
        },
        success: {
          50: '#ecfdf5',
          100: '#d1fae5',
          200: '#a7f3d0',
          500: '#10b981',
          600: '#059669',
          700: '#047857',
        },
        warning: {
          50: '#fffbeb',
          100: '#fef3c7',
          200: '#fde68a',
          500: '#f59e0b',
          600: '#d97706',
          700: '#b45309',
        },
        danger: {
          50: '#fff1f2',
          100: '#ffe4e6',
          200: '#fecdd3',
          500: '#f43f5e',
          600: '#e11d48',
          700: '#be123c',
        },
        info: {
          50: '#eff6ff',
          100: '#dbeafe',
          200: '#bfdbfe',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
        },
      },
    },
  },
  plugins: [],
}
