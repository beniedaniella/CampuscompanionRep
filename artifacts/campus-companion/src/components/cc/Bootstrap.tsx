import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { db } from "@/lib/db";
import { getSettings, saveSettings, useSettings } from "@/lib/settings";
import { readLegacyIndexedDB, importLegacy } from "@/lib/legacy";
import { registerPWA } from "@/lib/pwa";
import { startReminderLoop } from "@/lib/reminders";
import { publicAsset } from "@/lib/utils";

/** Applies theme, opens the local database, migrates v1 data found on this device, registers the SW. */
export function Bootstrap({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const settings = useSettings();

  useEffect(() => {
    let stop = () => {};
    (async () => {
      try {
        await db.open();
        const s = await getSettings();
        if (!s.legacyMigrated) {
          const legacy = await readLegacyIndexedDB();
          const hasData = (await db.subjects.count()) + (await db.chapters.count()) > 0;
          if (legacy && !hasData && ((legacy.subjects?.length ?? 0) > 0 || (legacy.chapters?.length ?? 0) > 0)) {
            const r = await importLegacy(legacy, "merge");
            toast.success(`Données de la première version récupérées : ${r.subjects.length} matière(s), ${r.chapters.length} chapitre(s).`);
          } else await saveSettings({ legacyMigrated: true });
        }
        if (navigator.storage?.persist) navigator.storage.persist().catch(() => undefined);
        setReady(true);
        stop = startReminderLoop();
        void registerPWA();
      } catch (e) {
        console.error(e);
        setError(e instanceof Error ? e.message : String(e));
      }
    })();
    return () => stop();
  }, []);

  useEffect(() => {
    const el = document.documentElement;
    el.dataset["theme"] = settings.theme;
    el.classList.toggle("dark", settings.dark);
    el.style.setProperty("--font-scale", String(settings.fontScale));
    const meta = document.querySelector('meta[name="theme-color"]');
    meta?.setAttribute("content", getComputedStyle(document.body).backgroundColor || "#243B70");
  }, [settings.theme, settings.dark, settings.fontScale]);

  if (error)
    return (
      <div className="flex min-h-screen items-center justify-center p-6 text-center">
        <div className="max-w-md">
          <h1 className="text-xl font-semibold">Stockage local indisponible</h1>
          <p className="mt-2 text-sm text-muted-foreground">Le navigateur refuse l'accès à IndexedDB (navigation privée ou stockage plein). Tes données ne peuvent pas être enregistrées. Détail : {error}</p>
        </div>
      </div>
    );
  if (!ready)
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3">
        <img src={publicAsset("favicon.svg")} alt="" className="size-16 animate-pulse rounded-2xl" />
        <p className="font-display text-lg">Campus Companion</p>
        <p className="text-sm text-muted-foreground">Ouverture de ton espace…</p>
      </div>
    );
  return <>{children}</>;
}
