import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Vite config for StudyGen AI's frontend.
// - @vitejs/plugin-react: enables JSX/Fast Refresh for React.
// - @tailwindcss/vite: Tailwind v4's official Vite integration.
//   No tailwind.config.js or postcss.config.js is needed with this
//   approach — Tailwind v4 is configured directly in CSS (see
//   src/index.css) rather than a separate JS config file.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: "0.0.0.0",
    port: 5173,
  },
});