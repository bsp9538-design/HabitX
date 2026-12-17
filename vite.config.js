import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: { rolldownOptions: { output: { codeSplitting: false } } },
  base: "./", // Ensures relative paths work on GitHub Pages, Vercel, Netlify, and subpaths
  server: {
    port: 3000,
    open: true,
  },
});
