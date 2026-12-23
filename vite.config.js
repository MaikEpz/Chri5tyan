import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss()],
  server: {
    watch: {
      usePolling: process.env.VITE_USE_POLLING === "true",
    },
  },
  build: {
    rolldownOptions: {
      input: {
        main: "index.html",
        terms: "terminos/index.html",
        privacy: "privacidad/index.html",
      },
    },
  },
  preview: {
    host: "0.0.0.0",
    port: Number(process.env.PORT) || 4173,
  },
});
