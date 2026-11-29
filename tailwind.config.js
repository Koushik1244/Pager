/** @type {import('tailwindcss').Config} */

module.exports = {
  darkMode: "class", // theme switching via .dark on <html> or <body>

  content: ["./src/**/*.{js,ts,jsx,tsx}"],

  theme: {
    extend: {
      colors: {
        // Core brand accent (same for light & dark)
        primary: "#866bff",

        // Opt-in design palette for readable UI in both themes.
        "light-muted": "#57536B",
        "dark-muted": "#BDB6D7",
        "dark-divider": "#4A416B",
        "light-control-border": "#817A96",
        "dark-control-border": "#8277A7",
        "light-action": "#5B3DC4",
        "light-action-hover": "#4B2BA9",
        "light-on-action": "#FFFFFF",
        "dark-action": "#C1B3FF",
        "dark-action-hover": "#D3C8FF",
        "dark-on-action": "#17102C",
        "light-open-surface": "#EEE8FF",
        "light-open-text": "#4A2E9F",
        "dark-open-surface": "#302550",
        "dark-open-text": "#DACFFF",
        "light-expired-surface": "#FFF1D4",
        "light-expired-text": "#714700",
        "dark-expired-surface": "#382811",
        "dark-expired-text": "#FFD892",
        "light-error-surface": "#FDEBED",
        "light-error-text": "#92283B",
        "dark-error-surface": "#3D212B",
        "dark-error-text": "#FFB5C2",

        // Semantic text colors
        textMainLight: "#282828",
        textMainDark: "#e6e6e6",
        textMutedDark: "#998dce",

        // Background layers
        backgroundLight: "#f6f5f8", // light mode page background
        backgroundDark: "#130f23", // deep dark for high contrast

        // Surface / card colors
        cardLight: "#ffffff",
        cardDark: "#1d1736",

        // Neutral dark (for chips, nav, etc.)
        neutralDark: "#282828",

        // Borders
        borderLight: "#E5E7EB",
        borderDark: "#1F1F23",
      },

      fontFamily: {
        // Use this everywhere: font-display
        display: ["var(--font-display)", "system-ui", "sans-serif"],
      },

      borderRadius: {
        // Light mode reference (rounded)
        DEFAULT: "1rem",
        lg: "2rem",
        xl: "3rem",
        full: "9999px",
      },

      boxShadow: {
        // Soft glow for accent buttons / FAB
        glow: "0 0 30px rgba(134, 107, 255, 0.35)",
      },

      backdropBlur: {
        xs: "2px",
        md: "12px",
      },
    },
  },

  plugins: [],
};
