/** Single service-worker registrar: never registers in dev, iframes or Lovable previews. */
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

function appServiceWorkerUrl() {
  const basePath = import.meta.env.BASE_URL || "/";
  const scope = new URL(basePath, window.location.origin);
  return new URL("sw.js", scope).toString();
}

async function unregisterAppSW() {
  const regs = await navigator.serviceWorker.getRegistrations();
  const expectedUrl = new URL(appServiceWorkerUrl());
  await Promise.all(regs
    .filter((registration) => [registration.active, registration.installing, registration.waiting]
      .some((worker) => worker?.scriptURL && new URL(worker.scriptURL).pathname === expectedUrl.pathname))
    .map((registration) => registration.unregister()));
}

export type PwaStatus = "active" | "disabled-preview" | "unsupported" | "error";
export async function registerPWA(): Promise<PwaStatus> {
  if (!("serviceWorker" in navigator)) return "unsupported";
  if (refused()) {
    await unregisterAppSW().catch(() => undefined);
    return "disabled-preview";
  }
  try {
    const swUrl = appServiceWorkerUrl();
    const scope = new URL(import.meta.env.BASE_URL || "/", window.location.origin).pathname;
    await navigator.serviceWorker.register(swUrl, { scope });
    return "active";
  } catch {
    return "error";
  }
}
