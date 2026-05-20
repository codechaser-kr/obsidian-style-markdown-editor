import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{css,ts,tsx}"],
  plugins: [],
  theme: {
    extend: {},
  },
} satisfies Config;
