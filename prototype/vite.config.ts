import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Relative base so the built `dist/` runs from any sub-path (or a static host
// that is not the domain root). Routing is hash-based for the same reason.
export default defineConfig({
  base: "./",
  plugins: [react()],
  server: { host: "0.0.0.0", port: 5173, allowedHosts: true },
  preview: { host: "0.0.0.0", port: 4173, allowedHosts: true },
  build: {
    target: "es2020",
    chunkSizeWarningLimit: 1500,
    // Keep the fonts as files. Inlined, the 3 kB operators font would add its
    // base64 to every page's CSS; as a file it is fetched only by a page that
    // uses one of its ten characters.
    assetsInlineLimit: 0,
  },
});
