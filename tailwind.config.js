/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Colores semánticos vía CSS variables (dark/light mode)
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        border: "hsl(var(--border))",
        ring: "hsl(var(--ring))",
        // Colores del explorador (referenciados en componentes existentes)
        explorer: {
          bg: "hsl(var(--explorer-bg))",
          surface: "hsl(var(--explorer-surface))",
          hover: "hsl(var(--explorer-hover))",
          selected: "hsl(var(--explorer-selected))",
          border: "hsl(var(--explorer-border))",
          text: "hsl(var(--explorer-text))",
          muted: "hsl(var(--explorer-muted))",
          accent: "hsl(var(--explorer-accent))",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      fontFamily: {
        mono: ["Consolas", "JetBrains Mono", "monospace"],
      },
    },
  },
  plugins: [],
};
