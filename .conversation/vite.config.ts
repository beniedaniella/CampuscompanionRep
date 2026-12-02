// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external: the Worker has no runtime module resolution, so
// the build fails. Never add compression (compressPublicAssets, vite-plugin-compression):
// hosting already compresses at the edge.
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
  vite: {
    // Pre-bundle every client library up front: discovering them mid-session makes Vite re-optimize
    // and serve two React copies ("Invalid hook call") until a full reload.
    optimizeDeps: {
      include: [
        "dexie",
        "dexie-react-hooks",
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
        "@radix-ui/react-alert-dialog",
        "@radix-ui/react-dialog",
        "@radix-ui/react-dropdown-menu",
        "@radix-ui/react-tabs",
        "@radix-ui/react-switch",
        "@radix-ui/react-label",
        "@radix-ui/react-slot",
      ],
    },
    plugins: [
      VitePWA({
        registerType: "autoUpdate",
        injectRegister: null,
        devOptions: { enabled: false },
        outDir: "dist/client",
        filename: "sw.js",
        includeAssets: ["favicon.svg", "icons/*.png"],
        manifest: {
          name: "Campus Companion — Mon université organisée",
          short_name: "Campus Companion",
          description: "Ton espace personnel pour organiser tes études universitaires, même hors connexion.",
          lang: "fr",
          start_url: "/",
          scope: "/",
          id: "/",
          display: "standalone",
          orientation: "portrait-primary",
          background_color: "#F7F9FC",
          theme_color: "#243B70",
          icons: [
            { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
            { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
            { src: "/icons/maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
            { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
          ],
        },
        workbox: {
          navigateFallback: null,
          globPatterns: ["**/*.{js,css,svg,png,woff2,webmanifest}"],
          maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
          runtimeCaching: [
            {
              urlPattern: ({ request, url }) => request.mode === "navigate" && !url.pathname.startsWith("/~oauth"),
              handler: "NetworkFirst",
              options: {
                networkTimeoutSeconds: 4,
                plugins: [
                  {
                    // Offline and never visited: fall back to the cached app shell; the client router renders the URL.
                    handlerDidError: async () => (await caches.match("/", { ignoreSearch: true })) ?? Response.error(),
                  },
                ],
              },
            },
            {
              urlPattern: ({ url }) => url.origin === "https://fonts.googleapis.com" || url.origin === "https://fonts.gstatic.com",
              handler: "CacheFirst",
              options: { cacheName: "google-fonts", expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 } },
            },
          ],
        },
      }),
    ],
  },
});
