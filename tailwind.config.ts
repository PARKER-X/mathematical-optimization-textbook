import type { Config } from "tailwindcss";
import typography from "@tailwindcss/typography";

const config: Config = {
  // Paper is always light
  darkMode: ["variant", "@media not print { &:is(.dark *) }"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        serif: ["var(--font-fraunces)", "Georgia", "serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      colors: {
        paper: "var(--bg-primary)",
        surface: "var(--bg-surface)",
        ink: "var(--text-primary)",
        muted: "var(--text-muted)",
        hairline: "var(--border-soft)",
        accent: "var(--accent-primary)",
        amberaccent: "var(--accent-secondary)",
      },
    },
  },
  plugins: [typography],
};

export default config;
