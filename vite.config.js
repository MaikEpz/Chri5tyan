import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss()],
  build: {
    rolldownOptions: {
      input: {
        main: "index.html",
        terms: "terminos/index.html",
        privacy: "privacidad/index.html",
      },
      output: {
        codeSplitting: {
          groups: [
            {
              name: "three-core",
              test: /node_modules[\\/]three[\\/]/,
              priority: 30,
              maxSize: 450 * 1024,
            },
            {
              name: "react-three",
              test: /node_modules[\\/]@react-three[\\/]/,
              // Keep shared React dependencies out of the 3D-only chunk so
              // public legal pages do not download the renderer and Three.js.
              includeDependenciesRecursively: false,
              priority: 20,
            },
            {
              name: "three-stdlib",
              test: /node_modules[\\/]three-stdlib[\\/]/,
              priority: 20,
            },
          ],
        },
      },
    },
  },
  preview: {
    host: "0.0.0.0",
    port: Number(process.env.PORT) || 4173,
  },
});
