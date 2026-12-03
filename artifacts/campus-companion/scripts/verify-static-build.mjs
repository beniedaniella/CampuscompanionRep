import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { resolve } from "node:path";

const dist = resolve("dist");
const requiredRoutes = [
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

async function exists(path) {
  try {
    await readFile(resolve(dist, path));
    return true;
  } catch {
    return false;
  }
}

for (const file of ["index.html", "404.html", "manifest.webmanifest", "sw.js"]) {
  assert.ok(await exists(file), `Build statique incomplet : ${file} absent`);
}

for (const route of requiredRoutes) {
  assert.ok(
    await exists(`${route}/index.html`),
    `Build statique incomplet : route ${route} absente`,
  );
}

const manifest = JSON.parse(
  await readFile(resolve(dist, "manifest.webmanifest"), "utf8"),
);
assert.ok(manifest.start_url, "Le manifest doit définir start_url");
assert.ok(manifest.scope, "Le manifest doit définir scope");
assert.ok(
  manifest.icons.some((icon) => icon.purpose?.split(" ").includes("maskable")),
  "Le manifest doit inclure une icône maskable",
);
for (const icon of manifest.icons) {
  assert.ok(await exists(icon.src), `Icône du manifest absente : ${icon.src}`);
}

const sw = await readFile(resolve(dist, "sw.js"), "utf8");
for (const route of requiredRoutes) {
  assert.ok(
    sw.includes(`${route}/index.html`),
    `Le service worker ne précache pas la route ${route}`,
  );
}
assert.match(sw, /index\.html/, "Le service worker doit prévoir une page de secours");

const files = await readdir(dist, { recursive: true });
assert.ok(files.some((file) => file.endsWith(".js")), "Bundle JavaScript absent");
assert.ok(files.some((file) => file.endsWith(".css")), "Bundle CSS absent");

console.log(
  `Build statique vérifié : ${requiredRoutes.length} routes, manifest, icônes et service worker.`,
);
