import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: "#1a2332",
        parchment: "#f7f1e8",
        sand: "#e8dcc8",
        olive: "#3d5a45",
        "olive-deep": "#2a3f31",
        gold: "#c4a35a",
        "gold-soft": "#d4bc7a",
        mist: "#8a9a8e",
        rose: "#a65d57",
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
