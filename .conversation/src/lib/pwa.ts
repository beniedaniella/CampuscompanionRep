/** Single service-worker registrar: never registers in dev, iframes or Lovable previews. */
import { METHODS } from "@/data/methods";

const SW_URL = "/sw.js";

function refused(): boolean {
  if (!import.meta.env.PROD) return true;
  if (window.self !== window.top) return true;
  const h = window.location.hostname.toLowerCase();
  const previewLabel = /^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/;
  const first = h.split(".")[0] ?? "";
  if ((h.endsWith(".lovable.app") || h.endsWith(".gpt-eng.com") || h.endsWith(".gptengineer.run")) && previewLabel.test(first)) return true;
  if (/^project--[a-z0-9-]+-dev\.(lovable\.app|gpt-eng\.com|gptengineer\.run)$/.test(h)) return true;
  if (h === "lovableproject.com" || h.endsWith(".lovableproject.com")) return true;
  if (h === "lovableproject-dev.com" || h.endsWith(".lovableproject-dev.com")) return true;
  if (h === "beta.lovable.dev" || h.endsWith(".beta.lovable.dev")) return true;
  if (new URLSearchParams(window.location.search).get("sw") === "off") return true;
  return false;
}

async function unregisterAppSW() {
  const regs = await navigator.serviceWorker.getRegistrations();
  await Promise.all(regs.filter((r) => r.active?.scriptURL.endsWith(SW_URL) || r.installing?.scriptURL.endsWith(SW_URL) || r.waiting?.scriptURL.endsWith(SW_URL)).map((r) => r.unregister()));
}

export type PwaStatus = "active" | "disabled-preview" | "unsupported" | "error";
export async function registerPWA(): Promise<PwaStatus> {
  if (!("serviceWorker" in navigator)) return "unsupported";
  if (refused()) {
    await unregisterAppSW().catch(() => undefined);
    return "disabled-preview";
  }
  try {
    const reg = await navigator.serviceWorker.register(SW_URL, { scope: "/" });
    try {
      const cache = await caches.open(`workbox-runtime-${reg.scope}`);
      const paths = [location.pathname, "/", "/agenda", "/cours", "/travaux", "/revisions", "/academie", "/bibliotheque", "/statistiques", "/parametres", ...METHODS.map((m) => `/academie/${m.id}`)];
      for (const p of Array.from(new Set(paths))) {
        if (!(await cache.match(p))) await cache.add(p).catch(() => undefined);
      }
    } catch {
      /* ignore */
    }
    return "active";
  } catch {
    return "error";
  }
}
