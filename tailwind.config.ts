import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Inter",
          "sans-serif",
        ],
        mono: [
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "Monaco",
          "Consolas",
          "monospace",
        ],
      },
      colors: {
        bg: {
          DEFAULT: "#0a0a0b",
          soft: "#111114",
          panel: "#15151a",
          raised: "#1b1b22",
          hover: "#23232c",
        },
        border: {
          DEFAULT: "#262630",
          soft: "#1d1d25",
        },
        fg: {
          DEFAULT: "#e7e7ea",
          muted: "#9b9ba3",
          dim: "#6a6a74",
        },
        accent: {
          DEFAULT: "#c96a3a",
          soft: "#3a2018",
          ring: "#ff8a5c",
        },
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(201, 106, 58, 0.35), 0 8px 32px -8px rgba(201, 106, 58, 0.35)",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0", transform: "translateY(4px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        pulseDot: {
          "0%, 100%": { opacity: "0.4" },
          "50%": { opacity: "1" },
        },
      },
      animation: {
        fadeIn: "fadeIn 160ms ease-out",
        shimmer: "shimmer 1.8s linear infinite",
        pulseDot: "pulseDot 1.2s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
