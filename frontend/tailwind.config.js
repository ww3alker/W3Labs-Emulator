/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#07090d",
        panel: "#0e1219",
        panel2: "#141a23",
        line: "#242c38",
        muted: "#8a94a6",
        lime: "#c8ff5a",
        violet: "#9d7bff",
        cyan: "#5de4ff",
      },
      fontFamily: {
        sans: ["Inter", "Segoe UI", "Arial", "sans-serif"],
        display: ["Inter", "Segoe UI", "Arial", "sans-serif"],
      },
      boxShadow: {
        glow: "0 0 36px rgba(200,255,90,.16)",
        card: "0 24px 80px rgba(0,0,0,.4)",
      },
      animation: {
        "pulse-soft": "pulse-soft 2.4s ease-in-out infinite",
        "scan": "scan 2.8s linear infinite",
      },
      keyframes: {
        "pulse-soft": { "0%,100%": { opacity: 0.55 }, "50%": { opacity: 1 } },
        scan: { from: { transform: "translateX(-120%)" }, to: { transform: "translateX(320%)" } },
      },
    },
  },
  plugins: [],
};
