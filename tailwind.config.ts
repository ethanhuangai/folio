import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Theme tokens. Dark values live in :root, Glass values in
        // [data-theme="glass"] (see app/globals.css).
        ink: {
          950: "var(--ink-950)",
          900: "var(--ink-900)",
          850: "var(--ink-850)",
          800: "var(--ink-800)",
          700: "var(--ink-700)",
          600: "var(--ink-600)",
          500: "var(--ink-500)",
          400: "var(--ink-400)",
          300: "var(--ink-300)",
          100: "var(--ink-100)",
        },
        folio: {
          soft: "var(--f-soft)",
          raise: "var(--f-raise)",
          hover: "var(--f-hover)",
          hover2: "var(--f-hover2)",
          hover3: "var(--f-hover3)",
          hover4: "var(--f-hover4)",
          strong: "var(--f-strong)",
          stronger: "var(--f-stronger)",
          tab: "var(--f-tab)",
          menu: "var(--f-menu)",
          sunken: "var(--f-sunken)",
          line: "var(--f-line)",
          divide: "var(--f-divide)",
          danger: "var(--f-danger)",
        },
        accent: {
          DEFAULT: "#7c3aed",
          soft: "#a78bfa",
        },
      },
      fontFamily: {
        sans: [
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Inter",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
        mono: [
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "Consolas",
          "Liberation Mono",
          "monospace",
        ],
      },
      fontSize: {
        doc: ["15.5px", { lineHeight: "1.75" }],
      },
      // One shared motion curve and short durations for every transition.
      transitionTimingFunction: {
        DEFAULT: "cubic-bezier(0.22, 0.61, 0.36, 1)",
        folio: "cubic-bezier(0.22, 0.61, 0.36, 1)",
      },
      transitionDuration: {
        DEFAULT: "180ms",
        fast: "140ms",
        base: "190ms",
        slow: "240ms",
      },
    },
  },
  plugins: [],
};

export default config;
