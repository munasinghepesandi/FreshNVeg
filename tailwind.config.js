/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
          primary: {
            DEFAULT: "#16A34A", // Main buttons, active tabs, primary CTA
            light: "#4ADE80", // Hover / subtle highlights
            dark: "#15803D", // Pressed states, strong emphasis
            deep: "#14532D", // Headings / dark forest accents
          },

          // Soft Green / Mint Surfaces (Cards, Badges, Chips)
          mint: {
            50: "#F0FDF4", // Soft green tint background / promo box
            100: "#DCFCE7", // Category chip / light badge fill
            200: "#BBF7D0", // Subtle green border
          },

          // White & Clean Neutrals (Backgrounds, Cards, Text)
          surface: {
            white: "#FFFFFF", // Pure white cards, modals, headers
            bg: "#F8FAFC", // Clean off-white app background
            subtle: "#F1F5F9", // Input fields, secondary pills
            border: "#E2E8F0", // Card & divider borders
          },

          ink: {
            DEFAULT: "#0F172A", // Primary dark text
            muted: "#475569", // Secondary descriptions / units (1kg, 500g)
            subtle: "#94A3B8", // Placeholders / inactive icons
          },

          // Status & Freshness Accents
          fresh: {
            success: "#16A34A", // In stock / order confirmed
            warning: "#F59E0B", // Low stock / limited offer
            danger: "#DC2626", // Out of stock / delete action
        },
      },
    },
  },
  plugins: [],
};
