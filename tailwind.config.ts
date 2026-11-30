import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: "#3c5d6c",
        parchment: "#ffffff",
        sand: "#d7e0e4",
        olive: "#26c2a3",
        "olive-deep": "#1a9e84",
        gold: "#f9c87c",
        "gold-soft": "#ffd9a0",
        mist: "#7a93a0",
        rose: "#ff8a71",
        canvas: "rgb(var(--c-canvas) / <alpha-value>)",
        surface: "rgb(var(--c-surface) / <alpha-value>)",
        navy: "rgb(var(--c-strong) / <alpha-value>)",
        muted: "rgb(var(--c-muted) / <alpha-value>)",
        coral: "rgb(var(--c-orange) / <alpha-value>)",
        "coral-soft": "rgb(var(--c-orange-soft) / <alpha-value>)",
        lagoon: "rgb(var(--c-green) / <alpha-value>)",
        "lagoon-soft": "rgb(var(--c-green-soft) / <alpha-value>)",
        sunny: "rgb(var(--c-yellow) / <alpha-value>)",
        "sunny-soft": "rgb(var(--c-yellow-soft) / <alpha-value>)",
        "sunny-ink": "rgb(var(--c-yellow-ink) / <alpha-value>)",
        ocean: "rgb(var(--c-blue) / <alpha-value>)",
        "ocean-soft": "rgb(var(--c-blue-soft) / <alpha-value>)",
        sidebar: "rgb(var(--c-sidebar) / <alpha-value>)",
      },
      fontFamily: {
        display: ["var(--font-display)", "Georgia", "serif"],
        body: ["var(--font-body)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
