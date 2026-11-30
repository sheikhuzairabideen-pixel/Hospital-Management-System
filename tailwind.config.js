/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        medilink: {
          navy: '#0b2038',
          slate: '#1e3a5f',
          accent: '#0284c7',
          surface: '#f8fafc',
          panel: '#ffffff',
          border: '#e2e8f0',
          danger: '#dc2626',
          warning: '#d97706',
          success: '#16a34a',
          text: '#0f172a',
          muted: '#64748b'
        }
      },
      fontFamily: {
        sans: ['Inter', 'Segoe UI', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['JetBrains Mono', 'Consolas', 'Courier New', 'monospace']
      }
    },
  },
  plugins: [],
}
