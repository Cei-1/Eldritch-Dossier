/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}", "./public/supabaseClient.js"],
  theme: {
    extend: {
      colors: {
        emerald: {
          400: "rgb(var(--c-e400) / <alpha-value>)",
          500: "rgb(var(--c-e500) / <alpha-value>)",
          600: "rgb(var(--c-e600) / <alpha-value>)",
          700: "rgb(var(--c-e700) / <alpha-value>)",
          800: "rgb(var(--c-e800) / <alpha-value>)",
          900: "rgb(var(--c-e900) / <alpha-value>)",
          950: "rgb(var(--c-e950) / <alpha-value>)",
        },
      },
    },
  },
  plugins: [],
};
