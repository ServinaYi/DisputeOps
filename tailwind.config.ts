import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        display: [
          '"Gabarito Variable"',
          '"Gabarito"',
          "ui-sans-serif",
          "system-ui",
          "sans-serif",
        ],
        sans: [
          '"Plus Jakarta Sans Variable"',
          '"Plus Jakarta Sans"',
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
        mono: [
          '"JetBrains Mono Variable"',
          '"JetBrains Mono"',
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "Consolas",
          "Courier New",
          "monospace",
        ],
      },
      colors: {
        bg: "var(--bg)",
        band: "var(--band)",
        surface: "var(--surface)",
        "line-border": "var(--border)",
        ink: "var(--ink)",
        "ink-2": "var(--ink-2)",
        "on-ink": "var(--on-ink)",
        stage: "var(--stage)",
        "stage-well": "var(--stage-well)",
        "stage-line": "var(--stage-line)",
        "on-stage": "var(--on-stage)",
        "on-stage-2": "var(--on-stage-2)",
        safe: "var(--safe)",
        caution: "var(--caution)",
        risk: "var(--risk)",
      },
    },
  },
  plugins: [],
};

export default config;
