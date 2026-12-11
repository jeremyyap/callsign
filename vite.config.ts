import { resolve } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Served as a GitHub Pages project site at jeremyy.dev/codenames/.
export default defineConfig({
  base: "/codenames/",
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, "index.html"),
        spymaster: resolve(import.meta.dirname, "spymaster.html"),
      },
    },
  },
});
