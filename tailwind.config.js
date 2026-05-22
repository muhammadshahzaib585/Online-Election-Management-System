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
        primary: {
          DEFAULT: "#8B5CF6", // Electric Violet
          dark: "#7C3AED",
        },
        accent:   "#06B6D4",
        success:  "#10B981",
        warning:  "#F59E0B",
        danger:   "#EF4444",
        brandBg: {
          light: "#F8FAFC",
          dark:  "#051424", // Onyx Black
        },
        brandSurface: {
          light: "#FFFFFF",
          dark:  "#0A1F35", // Slightly lighter for surfaces if needed, though prompt says pure black
        },
        brandText: {
          primary: "#0F172A",
          muted:   "#94A3B8", // Slate Gray
        },
        brandBorder: {
          light: "#E2E8F0",
          dark:  "rgba(255, 255, 255, 0.1)", // Glassmorphism border
        },
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "monospace"],
      },
      animation: {
        'page-enter': 'pageEnter 0.22s ease-out forwards',
        'slide-in-right': 'slideInRight 0.25s ease-out forwards',
        'pulse-ring': 'pulseRing 1.5s ease-out infinite',
        'fade-in': 'fadeIn 0.3s ease-out forwards',
      },
      keyframes: {
        pageEnter: {
          '0%':   { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideInRight: {
          '0%':   { opacity: '0', transform: 'translateX(32px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        pulseRing: {
          '0%':   { boxShadow: '0 0 0 0 rgba(99,102,241,0.35)' },
          '70%':  { boxShadow: '0 0 0 10px rgba(99,102,241,0)' },
          '100%': { boxShadow: '0 0 0 0 rgba(99,102,241,0)' },
        },
        fadeIn: {
          '0%':   { opacity: '0' },
          '100%': { opacity: '1' },
        },
      },
      boxShadow: {
        'glow-indigo': '0 0 20px rgba(99,102,241,0.25)',
        'glow-emerald': '0 0 20px rgba(16,185,129,0.2)',
        'card': '0 1px 3px rgba(0,0,0,0.04), 0 4px 12px rgba(0,0,0,0.04)',
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
      },
    },
  },
  plugins: [],
}
