import type { Config } from "tailwindcss";

export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "Geist", "ui-sans-serif", "system-ui", "sans-serif"]
      },
      colors: {
        ink: "var(--nx-text-primary)",
        slate: {
          50: "var(--nx-bg-secondary)",
          100: "var(--nx-bg-elevated)",
          200: "#e5e7eb",
          300: "#d1d5db",
          400: "var(--nx-text-muted)",
          500: "var(--nx-text-muted)",
          600: "var(--nx-text-secondary)",
          700: "var(--nx-text-primary)",
          800: "#e5e7eb",
          900: "#f9fafb",
          950: "var(--nx-bg-main)"
        },
        brand: {
          50: "var(--nx-blue-soft)",
          100: "#18315f",
          200: "#1d4ed8",
          300: "#2563eb",
          400: "#3b82f6",
          500: "var(--nx-blue)",
          600: "var(--nx-blue)",
          700: "#60a5fa",
          800: "#93c5fd"
        },
        emerald: {
          50: "#10271e",
          100: "#163529",
          200: "#24523b",
          300: "#86efac",
          500: "#22c55e",
          600: "#22c55e",
          700: "#4ade80",
          800: "#86efac"
        },
        amber: {
          50: "#2a2111",
          100: "#3a2b12",
          200: "#604416",
          300: "#a16207",
          700: "#fbbf24",
          800: "#fcd34d",
          900: "#fde68a",
          950: "#fef3c7"
        },
        rose: {
          50: "#2b151b",
          100: "#3a1c24",
          200: "#5c2832",
          300: "#7f1d1d",
          700: "#fca5a5",
          800: "#fecaca"
        },
        sky: {
          50: "#102333",
          100: "#15334a",
          200: "#1f4b69",
          700: "#7dd3fc",
          800: "#bae6fd"
        }
      },
      boxShadow: {
        soft: "0 18px 55px rgba(0, 0, 0, 0.28)",
        glow: "0 0 42px rgba(37, 99, 235, 0.18)"
      }
    }
  },
  plugins: []
} satisfies Config;
