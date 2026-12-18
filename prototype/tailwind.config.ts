import type { Config } from "tailwindcss";
import containerQueries from "@tailwindcss/container-queries";

/**
 * Accretion's Tailwind layer.
 *
 * Every colour resolves to a CSS custom property from src/styles/tokens.css.
 * There are no literal colours here: a component that needs a new colour needs
 * a token first, and a token needs a contrast entry in tools/contrast.mjs.
 *
 * Responsive variants are CONTAINER queries (@tablet:, @laptop:, @desktop:),
 * not media queries. The app always lives inside a frame element, so the
 * layout responds to the frame's width. That is what lets the prototype show
 * the same running app at phone, tablet and desktop widths.
 */
const rgb = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

/** A font size with a fixed fallback followed by a fluid clamp. Tailwind's CSS
 * output supports this pair (it emits two font-size declarations), but its
 * TypeScript types do not model it, hence the cast. */
type FluidRest = { lineHeight: string; letterSpacing: string; fontWeight: string };
const fluid = (fallback: string, size: string, rest: FluidRest) =>
  [[fallback, size], rest] as unknown as [string, FluidRest];

const config: Config = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  darkMode: ["selector", '[data-theme="dark"]'],
  theme: {
    extend: {
      containers: {
        mobile: "23.5rem", // 376px — large phones and up
        tablet: "48rem", // 768px — rail appears
        laptop: "64rem", // 1024px — full rail, multi-pane workspaces
        desktop: "80rem", // 1280px — three-pane workspaces
      },
      colors: {
        bg: { DEFAULT: rgb("bg"), deep: rgb("bg-deep") },
        surface: { DEFAULT: rgb("surface"), 2: rgb("surface-2") },
        line: { DEFAULT: rgb("border"), strong: rgb("border-strong"), input: rgb("input-border") },
        ink: rgb("text"),
        muted: rgb("text-muted"),
        subtle: rgb("text-subtle"),
        placeholder: rgb("text-placeholder"),
        disabled: rgb("text-disabled"),
        link: rgb("link"),
        focus: rgb("focus"),
        wash: {
          hover: "var(--fill-hover)",
          active: "var(--fill-active)",
          selected: "var(--fill-selected)",
        },
        accent: {
          DEFAULT: rgb("accent"),
          hover: rgb("accent-hover"),
          on: rgb("on-accent"),
          text: rgb("accent-text"),
          2: rgb("accent-2"),
        },
        gold: {
          DEFAULT: rgb("gold"),
          text: rgb("gold-text"),
          fill: rgb("gold-fill"),
          deep: rgb("gold-deep"),
          on: rgb("on-gold"),
        },
        ai: { surface: rgb("ai-surface"), 2: rgb("ai-surface-2") },
        success: { DEFAULT: rgb("success"), text: rgb("success-text") },
        warning: { DEFAULT: rgb("warning"), text: rgb("warning-text") },
        danger: { DEFAULT: rgb("danger"), text: rgb("danger-text") },
        info: { DEFAULT: rgb("info"), text: rgb("info-text") },
        subj: {
          physics: rgb("subj-physics"),
          chem: rgb("subj-chem"),
          bio: rgb("subj-bio"),
          math: rgb("subj-math"),
          cs: rgb("subj-cs"),
          econ: rgb("subj-econ"),
          english: rgb("subj-english"),
        },
        dest: { hs: rgb("hs-accent"), uni: rgb("uni-accent"), disc: rgb("disc-accent") },
        scrim: "var(--scrim)",
      },
      fontFamily: {
        display: ["var(--font-display)"],
        sans: ["var(--font-body)"],
        scholar: ["var(--font-scholar)"],
        mono: ["var(--font-mono)"],
      },
      fontSize: {
        // Display sizes are fluid between a 376px frame and a 1280px frame
        // (cqi = 1% of the frame's inline size), with a fixed fallback first.
        "display-xl": fluid("1.875rem", "clamp(2.25rem, 1.94rem + 1.33cqi, 3rem)", { lineHeight: "1.08", letterSpacing: "-0.03em", fontWeight: "600" }),
        "display-lg": fluid("1.625rem", "clamp(1.75rem, 1.54rem + 0.88cqi, 2.25rem)", { lineHeight: "1.14", letterSpacing: "-0.025em", fontWeight: "600" }),
        "display-md": fluid("1.25rem", "clamp(1.375rem, 1.27rem + 0.44cqi, 1.625rem)", { lineHeight: "1.22", letterSpacing: "-0.02em", fontWeight: "600" }),
        title: fluid("1.0625rem", "clamp(1.125rem, 1.06rem + 0.27cqi, 1.25rem)", { lineHeight: "1.35", letterSpacing: "-0.012em", fontWeight: "600" }),
        "body-lg": ["1.0625rem", { lineHeight: "1.7" }],
        body: ["1rem", { lineHeight: "1.5" }],
        "body-sm": ["0.875rem", { lineHeight: "1.45" }],
        caption: ["0.8125rem", { lineHeight: "1.35" }],
        micro: ["0.75rem", { lineHeight: "1.2", letterSpacing: "0.08em" }],
        "mono-lg": ["1.5rem", { lineHeight: "1.2", letterSpacing: "-0.02em" }],
        // The scholar voice: Gnostiri's own prose and the titles of what it wrote.
        "scholar-xl": fluid("1.625rem", "clamp(1.875rem, 1.6rem + 1.2cqi, 2.5rem)", { lineHeight: "1.14", letterSpacing: "-0.02em", fontWeight: "500" }),
        "scholar-lg": fluid("1.25rem", "clamp(1.375rem, 1.3rem + 0.33cqi, 1.625rem)", { lineHeight: "1.28", letterSpacing: "-0.012em", fontWeight: "500" }),
        scholar: ["1.125rem", { lineHeight: "1.72" }],
        "scholar-sm": ["1rem", { lineHeight: "1.62" }],
      },
      borderRadius: {
        xs: "var(--radius-xs)",
        sm: "var(--radius-sm)",
        md: "var(--radius-md)",
        lg: "var(--radius-lg)",
        xl: "var(--radius-xl)",
      },
      spacing: {
        ws: "var(--ws-gap)",
        "ws-pad": "var(--ws-pad)",
        "control-sm": "var(--control-sm)",
        "control-md": "var(--control-md)",
        "control-lg": "var(--control-lg)",
        row: "var(--row-h)",
      },
      boxShadow: {
        plate: "var(--shadow-plate)",
        raised: "var(--shadow-raised)",
        overlay: "var(--shadow-overlay)",
        gold: "var(--shadow-gold)",
      },
      maxWidth: { container: "var(--container)", measure: "var(--measure)", aside: "var(--aside-w)" },
      transitionTimingFunction: {
        standard: "var(--ease-standard)",
        emphasized: "var(--ease-emphasized)",
        exit: "var(--ease-exit)",
      },
      transitionDuration: {
        micro: "var(--dur-micro)",
        fast: "var(--dur-fast)",
        base: "var(--dur-base)",
        slow: "var(--dur-slow)",
      },
      keyframes: {
        "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
        "fade-up": {
          from: { opacity: "0", transform: "translateY(6px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "sheet-up": {
          from: { transform: "translateY(100%)" },
          to: { transform: "translateY(0)" },
        },
        "panel-in": {
          from: { opacity: "0", transform: "translateX(16px)" },
          to: { opacity: "1", transform: "translateX(0)" },
        },
        shimmer: {
          "0%": { opacity: "0.55" },
          "50%": { opacity: "1" },
          "100%": { opacity: "0.55" },
        },
        orbit: { to: { transform: "rotate(360deg)" } },
      },
      animation: {
        "fade-in": "fade-in var(--dur-fast) var(--ease-standard) both",
        "fade-up": "fade-up var(--dur-base) var(--ease-emphasized) both",
        "sheet-up": "sheet-up var(--dur-base) var(--ease-emphasized) both",
        "panel-in": "panel-in var(--dur-base) var(--ease-emphasized) both",
        shimmer: "shimmer 1.6s var(--ease-standard) infinite",
        orbit: "orbit 2.4s linear infinite",
      },
      zIndex: { rail: "20", bar: "30", popover: "40", overlay: "50", toast: "60" },
    },
  },
  plugins: [containerQueries],
};

export default config;
