import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/data/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        "solana-green": "#7cffa8",
        "solana-cyan": "#6ee7f9",
        "solana-violet": "#a78bfa",
        "solana-orange": "#fbbf24",
        navy: "#0b1020",
        "navy-light": "#151b2e"
      },
      boxShadow: {
        panel: "0 1px 2px rgba(15, 23, 42, 0.05), 0 24px 70px -45px rgba(15, 23, 42, 0.45)",
        glow: "0 0 36px rgba(124, 255, 168, 0.22)",
        sidebar: "0 16px 60px -42px rgba(2, 6, 23, 0.8)"
      }
    }
  },
  plugins: []
};

export default config;
