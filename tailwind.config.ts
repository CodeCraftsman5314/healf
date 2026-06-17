import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Healf-ish accent; kept minimal — clean/functional is the bar.
        brand: {
          DEFAULT: "#1a7a4c",
          dark: "#13593a",
        },
      },
    },
  },
  plugins: [],
};

export default config;
