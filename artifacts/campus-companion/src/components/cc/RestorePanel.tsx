import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Pill } from "./ui";
import { applyRestore, readBackupFile, download, type RestorePreview } from "@/lib/backup";
import { db } from "@/lib/db";
import { fmtSize } from "@/lib/actions";

export function RestorePanel() {
  const [preview, setPreview] = useState<RestorePreview | null>(null);
  const [error, setError] = useState("");
  const [mode, setMode] = useState<"merge" | "replace">("merge");
  const [busy, setBusy] = useState(false);
  const backups = useLiveQuery(() => db.backups.orderBy("createdAt").reverse().toArray(), []) ?? [];

  return (
    <div className="grid gap-3">
      <Input
        type="file"
        accept=".json,.zip,application/json,application/zip"
        aria-label="Fichier de sauvegarde à restaurer"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          setPreview(null);
          setError("");
          if (!f) return;
          try {
            setPreview(await readBackupFile(f));
          } catch (err) {
            setError(err instanceof Error ? err.message : "Fichier illisible");
          }
        }}
      />
      {error && <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{error} Aucune donnée n'a été modifiée.</p>}
      {preview && (
        <div className="grid gap-3 rounded-xl border border-border p-3 text-sm">
          <div className="flex flex-wrap gap-1.5">
            <Pill tone="good">Format valide</Pill>
            <Pill>{preview.kind === "legacy" ? "Version 1 (ancienne application)" : `Version ${preview.version}`}</Pill>
            {preview.exportedAt && <Pill>Exportée le {new Date(preview.exportedAt).toLocaleString("fr-FR")}</Pill>}
          </div>
          <div>
            <b>Aperçu du contenu :</b>
            <ul className="mt-1 grid grid-cols-2 gap-x-4 text-xs sm:grid-cols-3">{Object.entries(preview.counts).map(([k, v]) => <li key={k}>{k} : <b>{v}</b></li>)}</ul>
          </div>
          {preview.warnings.map((w) => <p key={w} className="rounded-lg bg-warning/12 p-2 text-xs text-warning">{w}</p>)}
          <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Mode de restauration">
            <button type="button" role="radio" aria-checked={mode === "merge"} onClick={() => setMode("merge")} className={`rounded-xl border p-3 text-left ${mode === "merge" ? "border-primary bg-primary/10" : "border-border"}`}><b>Fusionner</b><div className="text-xs text-muted-foreground">Ajoute et met à jour les éléments, sans supprimer les données actuelles.</div></button>
            <button type="button" role="radio" aria-checked={mode === "replace"} onClick={() => setMode("replace")} className={`rounded-xl border p-3 text-left ${mode === "replace" ? "border-primary bg-primary/10" : "border-border"}`}><b>Remplacer</b><div className="text-xs text-muted-foreground">Une sauvegarde de sécurité est créée automatiquement avant de tout remplacer.</div></button>
          </div>
          <Button
            disabled={busy}
            onClick={async () => {
              if (mode === "replace" && !window.confirm("Remplacer toutes les données actuelles ? Une sauvegarde de sécurité sera créée d'abord.")) return;
              setBusy(true);
              try {
                await applyRestore(preview, mode);
                toast.success(mode === "replace" ? "Restauration terminée (sauvegarde de sécurité créée)." : "Fusion terminée.");
                setPreview(null);
              } catch (err) {
                console.error(err);
                toast.error(`Restauration échouée : ${err instanceof Error ? err.message : "erreur"}. Tes données existantes n'ont pas été modifiées.`);
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? "Restauration…" : mode === "merge" ? "Fusionner ces données" : "Remplacer par cette sauvegarde"}
          </Button>
        </div>
      )}
      {backups.length > 0 && (
        <div className="text-sm">
          <b>Sauvegardes de sécurité internes</b>
          <ul className="mt-1 divide-y divide-border">
            {backups.map((b) => (
              <li key={b.id} className="flex items-center justify-between gap-2 py-1.5">
                <span className="min-w-0 truncate text-xs">{b.label} · {fmtSize(b.size)} <span className="text-muted-foreground">({b.reason})</span></span>
                <Button size="sm" variant="outline" onClick={() => download(new Blob([b.json], { type: "application/json" }), `securite-${b.createdAt.slice(0, 10)}.json`)}>Télécharger</Button>
              </li>
            ))}
          </ul>
          <p className="mt-1 text-xs text-muted-foreground">Les sauvegardes de sécurité ne contiennent pas les fichiers joints. Garde aussi des exports ZIP hors de l'appareil.</p>
        </div>
      )}
    </div>
  );
}
