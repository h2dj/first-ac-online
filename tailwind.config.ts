import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#f0f9f5",
          100: "#dbf0e4",
          200: "#b8e1cb",
          300: "#8bccab",
          400: "#5cb188",
          500: "#38966c",
          600: "#277957",
          700: "#1f6148",
          800: "#1c4d3b",
          900: "#183f32",
        },
      },
    },
  },
  plugins: [],
};

export default config;
