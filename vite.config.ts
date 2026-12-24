import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const pages = ["index", "loom", "poster", "fees", "clinic"];

export default defineConfig({
  base: "./",
  plugins: [react()],
  build: { target: "es2023", rollupOptions: { input: Object.fromEntries(pages.map((p) => [p, `${p}.html`])) } },
});
