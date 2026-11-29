/** @type {import('tailwindcss').Config} */

module.exports = {
  darkMode: "class", // theme switching via .dark on <html> or <body>

  content: ["./src/**/*.{js,ts,jsx,tsx}"],

  theme: {
    extend: {
      colors: {
        // Pager v2 tokens. Older classes support screens still in the rollout.
        "ink-canvas": "#0B0D10",
        "ink-surface": "#12161B",
        "ink-inset": "#1A2027",
        "ink-line": "#303740",
        "ink-control": "#697581",
        "ink-text": "#EDF1F4",
        "ink-muted": "#AAB4BF",
        "paper-canvas": "#F6F4EE",
        "paper-surface": "#FFFFFF",
        "paper-inset": "#ECE9DF",
        "paper-line": "#D8D5CB",
        "paper-control": "#72786A",
        "paper-text": "#181D18",
        "paper-muted": "#485046",
        "lime": "#C8F545",
        "lime-hover": "#D8FA70",
        "olive": "#3B530D",
        "ink-open": "#243019",
        "paper-open": "#E6F2C9",
        "coral": "#FF6B57",
        "ink-alert": "#351C1C",
        "paper-alert": "#FCE8E1",
        "paper-alert-text": "#8D2F23",
        "aqua": "#4FD1C5",
        "ink-info": "#153032",
        "paper-info": "#DFF4EF",
        "paper-info-text": "#125F59",
        "mint": "#96D3AE",
        "ink-paid": "#172E24",
        "paper-paid": "#E2F1E6",
        "paper-paid-text": "#24523A",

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
        display: ["var(--font-bricolage, Arial)", "sans-serif"],
        body: ["var(--font-instrument, Arial)", "sans-serif"],
        mono: ["var(--font-geist-mono, Consolas)", "monospace"],
      },

      borderRadius: {
        field: "6px",
        control: "10px",
        panel: "16px",
        // Light mode reference (rounded)
        DEFAULT: "1rem",
        lg: "2rem",
        xl: "3rem",
        full: "9999px",
      },

      boxShadow: {
        overlay: "0 8px 24px rgba(11, 13, 16, 0.18)",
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
