// @ts-check
import { defineConfig } from "astro/config";

import tailwindcss from "@tailwindcss/vite";

import sitemap from "@astrojs/sitemap";

import { pack } from "./game/pack.mjs";

// The hidden game downloads one level at a time. Does nothing if the files are up to date.
pack(new URL("./public/doom/levels/", import.meta.url));

// https://astro.build/config
export default defineConfig({
  integrations: [sitemap({ filter: (page) => !page.endsWith("/doom/") })],
  vite: {
    plugins: [tailwindcss()],
  },
  site: "https://saklani.dev",
  // Astro 7 defaults to "jsx" whitespace stripping; keep v6 rendering.
  compressHTML: true,
});
