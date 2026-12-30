import { defineConfig } from "vite";

export default defineConfig({
  base: "/global-business-clock/",
  appType: "spa",
  build: {
    target: "es2022",
    sourcemap: false,
  },
  server: {
    host: "127.0.0.1",
    port: 5173,
  },
  preview: {
    host: "127.0.0.1",
    port: 4173,
  },
});
