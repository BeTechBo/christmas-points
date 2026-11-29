import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        arabic: ["var(--font-arabic)", "Segoe UI", "system-ui", "sans-serif"],
        cinzel: ["var(--font-cinzel)", "serif"],
      },
      animation: {
        shimmer: "shimmer 3s linear infinite",
        "pulse-glow": "pulseGlow 2s ease-in-out infinite",
        snowfall: "snowfall 8s linear infinite",
      },
      keyframes: {
        shimmer: {
          "0%": { backgroundPosition: "-200% center" },
          "100%": { backgroundPosition: "200% center" },
        },
        pulseGlow: {
          "0%, 100%": { boxShadow: "0 0 10px currentColor" },
          "50%": { boxShadow: "0 0 30px currentColor, 0 0 60px currentColor" },
        },
        snowfall: {
          "0%": { transform: "translateY(-10px) rotate(0deg)", opacity: "0" },
          "10%": { opacity: "1" },
          "90%": { opacity: "0.5" },
          "100%": { transform: "translateY(100vh) rotate(360deg)", opacity: "0" },
        },
      },
      backgroundImage: {
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
        "gradient-conic":
          "conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))",
      },
      colors: {
        // Kafela colors
        faris: {
          primary: "#8B1A1A",
          accent: "#C0A030",
        },
        babel: {
          primary: "#2D1B69",
          accent: "#9B59B6",
        },
        sheba: {
          primary: "#1A5C38",
          accent: "#27AE60",
        },
        arabia: {
          primary: "#8B4513",
          accent: "#E67E22",
        },
      },
    },
  },
  plugins: [],
};
export default config;
