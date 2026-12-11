import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// `base: "./"` lets the built app run from any sub-path (GitHub Pages, a file server, a USB stick).
export default defineConfig({
  base: "./",
  plugins: [react()],
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
