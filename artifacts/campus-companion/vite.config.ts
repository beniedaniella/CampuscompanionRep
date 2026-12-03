import { resolve } from "node:path";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, type Plugin } from "vite";
import { VitePWA } from "vite-plugin-pwa";

const base = process.env.VITE_BASE_PATH || process.env.BASE_PATH || "/";
const projectRoot = process.cwd();
const staticRoutes = [
  "agenda",
  "cours",
  "travaux",
  "revisions",
  "academie",
  "bibliotheque",
  "statistiques",
  "parametres",
  "notes",
];

function staticRouteDocuments(): Plugin {
  return {
    name: "campus-companion-static-route-documents",
    apply: "build",
    generateBundle: {
      order: "post",
      handler(_options, bundle) {
        const index = bundle["index.html"];
        if (!index || index.type !== "asset") {
          throw new Error("Le build statique doit contenir index.html.");
        }

        const html =
          typeof index.source === "string"
            ? index.source
            : Buffer.from(index.source).toString("utf8");

        for (const route of staticRoutes) {
          this.emitFile({
            type: "asset",
            fileName: `${route}/index.html`,
            source: html,
          });
        }
        this.emitFile({ type: "asset", fileName: "404.html", source: html });
      },
    },
  };
}

export default defineConfig({
  base,
  root: projectRoot,
  plugins: [
    react(),
    tailwindcss(),
    staticRouteDocuments(),
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: null,
      devOptions: { enabled: false },
      includeAssets: ["favicon.svg", "icons/*.png"],
      manifest: {
        id: "./",
        name: "Campus Companion — Mon université organisée",
        short_name: "Campus Companion",
        description:
          "Ton espace personnel pour organiser tes études universitaires, même hors connexion.",
        lang: "fr",
        start_url: "./",
        scope: "./",
        display: "standalone",
        orientation: "portrait-primary",
        background_color: "#F7F9FC",
        theme_color: "#243B70",
        icons: [
          { src: "icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
          { src: "icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
          { src: "icons/maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
          { src: "icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        clientsClaim: true,
        skipWaiting: true,
        cleanupOutdatedCaches: true,
        navigateFallback: "index.html",
        globPatterns: [
          "**/*.{js,css,html,svg,png,webp,ico,webmanifest}",
        ],
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
      },
    }),
  ],
  resolve: {
    alias: {
      "@": resolve(projectRoot, "src"),
    },
    dedupe: ["react", "react-dom"],
  },
  optimizeDeps: {
    include: [
      "dexie",
      "dexie-react-hooks",
      "@tanstack/react-router",
      "@tanstack/react-query",
      "@tiptap/react",
      "@tiptap/starter-kit",
      "@tiptap/extension-image",
      "@tiptap/extension-table",
      "@tiptap/extension-placeholder",
      "jszip",
      "jspdf",
      "turndown",
      "turndown-plugin-gfm",
      "recharts",
      "sonner",
    ],
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
  },
  server: {
    port: Number(process.env.PORT || 5173),
    host: "0.0.0.0",
    strictPort: true,
    allowedHosts: true,
  },
  preview: {
    port: Number(process.env.PORT || 4173),
    host: "0.0.0.0",
    allowedHosts: true,
  },
});
