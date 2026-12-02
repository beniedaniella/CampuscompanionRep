import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Bell, Cloud, Database, Download, HardDrive, Lock, Moon, Palette, Plus, Smartphone, Trash2, User, Info, RotateCcw, GraduationCap } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { PageHeader, Section, Field, Pill } from "@/components/cc/ui";
import { RestorePanel } from "@/components/cc/RestorePanel";
import { useSettings, saveSettings, type AppSettings } from "@/lib/settings";
import { exportCSV, exportJSON, exportZIP, APP_VERSION } from "@/lib/backup";
import { loadDemo, removeDemo, countDemo } from "@/lib/demo";
import { db, stamp, touch } from "@/lib/db";
import { fmtSize } from "@/lib/actions";
import { cn, publicAsset } from "@/lib/utils";

export const Route = createFileRoute("/parametres")({
  head: () => ({
    meta: [
      { title: "Paramètres — Campus Companion" },
      { name: "description", content: "Profil, thèmes, notifications, préférences de révision, sauvegarde et restauration." },
      { property: "og:title", content: "Paramètres — Campus Companion" },
      { property: "og:description", content: "Profil, thèmes, notifications, préférences de révision, sauvegarde et restauration." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Settings,
});

const THEMES: { id: AppSettings["theme"]; name: string; desc: string; colors: string[] }[] = [
  { id: "soft", name: "Soft Academia", desc: "Élégant, académique, apaisant", colors: ["#243B70", "#829BD0", "#D7EFFF", "#E6E6FA", "#FBFCFC", "#D9B382"] },
  { id: "lavender", name: "Lavender Study", desc: "Féminin, doux, pastel raffiné", colors: ["#49416D", "#A99BCB", "#DCD6F5", "#D7EFFF", "#FAF9FF", "#C6B8AD"] },
  { id: "kawaii", name: "Kawaii Pastel", desc: "Joyeux, coloré, harmonieux", colors: ["#F2A7C3", "#FFC6A8", "#FFE38F", "#A8DCC5", "#C9B6EC", "#D7EFFF", "#FFFAF4"] },
];

interface BIPEvent extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }

function Settings() {
  const s = useSettings();
  const [profile, setProfile] = useState(s.profile);
  const [intervals, setIntervals] = useState(s.intervals.join(", "));
  const [estimate, setEstimate] = useState<{ usage: number; quota: number } | null>(null);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [perm, setPerm] = useState<string>("default");
  const [installEvt, setInstallEvt] = useState<BIPEvent | null>(null);
  const [standalone, setStandalone] = useState(false);
  const demoCount = useLiveQuery(countDemo, []) ?? 0;
  const counts = useLiveQuery(async () => ({ att: await db.attachments.count(), ch: await db.chapters.count(), subj: await db.subjects.count() }), []);

  useEffect(() => setProfile(s.profile), [s.profile]);
  useEffect(() => setIntervals(s.intervals.join(", ")), [s.intervals]);
  useEffect(() => {
    navigator.storage?.estimate?.().then((e) => setEstimate({ usage: e.usage ?? 0, quota: e.quota ?? 0 })).catch(() => undefined);
    navigator.storage?.persisted?.().then(setPersisted).catch(() => undefined);
    setPerm(typeof Notification === "undefined" ? "unsupported" : Notification.permission);
    setStandalone(window.matchMedia("(display-mode: standalone)").matches);
    const h = (e: Event) => { e.preventDefault(); setInstallEvt(e as BIPEvent); };
    window.addEventListener("beforeinstallprompt", h);
    return () => window.removeEventListener("beforeinstallprompt", h);
  }, [counts?.att]);

  const pf = (k: keyof typeof profile, label: string) => (
    <Field label={label} htmlFor={`p-${k}`}><Input id={`p-${k}`} value={profile[k]} onChange={(e) => setProfile({ ...profile, [k]: e.target.value })} /></Field>
  );

  return (
    <div className="grid grid-cols-1 gap-5">
      <PageHeader title="Paramètres" subtitle="Personnalise ton espace et protège tes données." />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Section title={<span className="flex items-center gap-2"><User className="size-5 text-primary" />Profil étudiant</span>}>
          <div className="grid gap-3 sm:grid-cols-2">
            {pf("name", "Prénom ou nom d'affichage")}
            {pf("field", "Filière")}
            {pf("university", "Université")}
            {pf("faculty", "Faculté")}
            {pf("department", "Département")}
            {pf("level", "Niveau")}
            {pf("academicYear", "Année académique")}
            {pf("semester", "Semestre")}
          </div>
          <Button className="mt-4" onClick={async () => { await saveSettings({ profile }); toast.success("Profil enregistré"); }}>Enregistrer le profil</Button>
        </Section>

        <Section title={<span className="flex items-center gap-2"><Palette className="size-5 text-primary" />Thème et affichage</span>}>
          <div className="grid gap-2" role="radiogroup" aria-label="Thème">
            {THEMES.map((th) => (
              <button key={th.id} type="button" role="radio" aria-checked={s.theme === th.id} onClick={() => saveSettings({ theme: th.id })} className={cn("flex items-center justify-between gap-3 rounded-xl border-2 p-3 text-left transition-colors", s.theme === th.id ? "border-primary bg-primary/5" : "border-border")}>
                <div className="min-w-0"><div className="font-semibold">{th.name}</div><div className="text-xs text-muted-foreground">{th.desc}</div></div>
                <div className="flex shrink-0 -space-x-1.5">{th.colors.map((c) => <span key={c} className="size-6 rounded-full border-2 border-card" style={{ backgroundColor: c }} />)}</div>
              </button>
            ))}
          </div>
          <div className="mt-4 flex items-center justify-between gap-2 rounded-xl bg-muted p-3"><span className="flex items-center gap-2 font-semibold"><Moon className="size-4" />Mode sombre</span><Switch checked={s.dark} onCheckedChange={(v) => saveSettings({ dark: v })} aria-label="Mode sombre" /></div>
          <Field label={`Taille du texte : ${Math.round(s.fontScale * 100)} %`} htmlFor="font-scale">
            <input id="font-scale" type="range" min={0.9} max={1.25} step={0.05} value={s.fontScale} onChange={(e) => saveSettings({ fontScale: Number(e.target.value) })} className="w-full accent-primary" />
          </Field>
        </Section>

        <StructureSection />

        <Section title={<span className="flex items-center gap-2"><RotateCcw className="size-5 text-primary" />Préférences de révision</span>}>
          <Field label="Intervalles de base (jours)" htmlFor="intervals" hint="Calendrier initial, adapté ensuite à chaque chapitre selon tes résultats et sa difficulté.">
            <Input id="intervals" value={intervals} onChange={(e) => setIntervals(e.target.value)} />
          </Field>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <Field label="Objectif de révisions / jour" htmlFor="daily"><Input id="daily" type="number" min={1} max={50} value={s.dailyTarget} onChange={(e) => saveSettings({ dailyTarget: Math.max(1, Math.min(50, Number(e.target.value) || 1)) })} /></Field>
            <Field label="Nouveaux chapitres / jour" htmlFor="newper"><Input id="newper" type="number" min={0} max={20} value={s.newPerDay} onChange={(e) => saveSettings({ newPerDay: Math.max(0, Math.min(20, Number(e.target.value) || 0)) })} /></Field>
          </div>
          <Button className="mt-4" onClick={async () => {
            const vals = intervals.split(/[,;\s]+/).map(Number).filter((n) => Number.isInteger(n) && n > 0).sort((a, b) => a - b);
            if (!vals.length) { toast.error("Entre au moins un intervalle valide (nombres entiers positifs)."); return; }
            await saveSettings({ intervals: vals });
            toast.success("Intervalles enregistrés");
          }}>Enregistrer les intervalles</Button>
        </Section>

        <Section title={<span className="flex items-center gap-2"><Bell className="size-5 text-primary" />Notifications et rappels</span>}>
          <div className="flex items-center justify-between gap-2"><span className="text-sm">Autorisation du navigateur</span><Pill tone={perm === "granted" ? "good" : perm === "denied" ? "danger" : "muted"}>{perm === "granted" ? "Accordée" : perm === "denied" ? "Refusée" : perm === "unsupported" ? "Non prise en charge" : "Non demandée"}</Pill></div>
          <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-muted p-3">
            <span className="text-sm font-semibold">Activer les rappels</span>
            <Switch checked={s.notifications} aria-label="Activer les rappels" onCheckedChange={async (v) => {
              if (v && typeof Notification !== "undefined" && Notification.permission !== "granted") {
                const p = await Notification.requestPermission();
                setPerm(p);
                if (p !== "granted") { toast.error("Autorisation refusée : active les notifications dans les réglages du navigateur."); return; }
              }
              await saveSettings({ notifications: v });
            }} />
          </div>
          <Button variant="outline" size="sm" className="mt-3" disabled={perm !== "granted"} onClick={() => new Notification("Campus Companion", { body: "Les notifications fonctionnent", icon: publicAsset("icons/icon-192.png") })}>Envoyer une notification de test</Button>
          <p className="mt-3 rounded-xl bg-warning/10 p-3 text-xs text-warning">
            Limitation : une application web ne peut pas programmer de notification exacte quand elle est complètement fermée. Les rappels d'événements et de révisions s'affichent lorsque l'application est ouverte ou installée et active en arrière-plan. Sur Android, installe l'application et autorise les notifications pour de meilleurs résultats.
          </p>
        </Section>

        <Section id="sauvegarde" className="lg:col-span-2" title={<span className="flex items-center gap-2"><Download className="size-5 text-primary" />Sauvegarde et exports</span>}>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="grid content-start gap-2">
              <p className="text-sm text-muted-foreground">Dernière sauvegarde : {s.lastBackupAt ? new Date(s.lastBackupAt).toLocaleString("fr-FR") : "jamais"}</p>
              <Button onClick={async () => { await exportZIP(); await saveSettings({ lastBackupAt: new Date().toISOString() }); toast.success("Sauvegarde ZIP complète téléchargée"); }}><HardDrive className="size-4" />Export ZIP complet (données + pièces jointes)</Button>
              <Button variant="outline" onClick={async () => { await exportJSON(); await saveSettings({ lastBackupAt: new Date().toISOString() }); toast.success("Export JSON téléchargé"); }}><Database className="size-4" />Export JSON (données structurées)</Button>
              <div className="text-xs font-bold uppercase text-muted-foreground">Exports CSV</div>
              <div className="flex flex-wrap gap-2">
                {([["chapters", "Chapitres"], ["revisions", "Révisions"], ["tasks", "Travaux"], ["events", "Agenda"], ["exams", "Examens"], ["documents", "Bibliothèque"]] as const).map(([k, l]) => <Button key={k} size="sm" variant="outline" onClick={() => exportCSV(k)}>{l}</Button>)}
              </div>
              <p className="text-xs text-muted-foreground">Export PDF : depuis chaque chapitre (Exporter → PDF) et depuis Statistiques (Bilan PDF).</p>
            </div>
            <div>
              <div className="mb-2 text-sm font-semibold">Importation et restauration</div>
              <p className="mb-2 text-xs text-muted-foreground">Accepte les sauvegardes ZIP/JSON de cette version et les sauvegardes JSON de la première version de Campus Companion. Le format et la version sont vérifiés et un aperçu est affiché avant toute modification.</p>
              <RestorePanel />
            </div>
          </div>
        </Section>

        <Section title={<span className="flex items-center gap-2"><HardDrive className="size-5 text-primary" />Stockage</span>}>
          <ul className="grid gap-1 text-sm">
            <li>Espace utilisé : <b>{estimate ? fmtSize(estimate.usage) : "—"}</b>{estimate?.quota ? ` sur ${fmtSize(estimate.quota)} disponibles` : ""}</li>
            <li>{counts?.subj ?? 0} matière(s), {counts?.ch ?? 0} chapitre(s), {counts?.att ?? 0} fichier(s) joint(s)</li>
            <li>Stockage persistant : <Pill tone={persisted ? "good" : "warn"}>{persisted === null ? "inconnu" : persisted ? "activé" : "non garanti"}</Pill></li>
          </ul>
          {!persisted && <Button size="sm" variant="outline" className="mt-3" onClick={async () => { const ok = await navigator.storage?.persist?.(); setPersisted(!!ok); toast[ok ? "success" : "error"](ok ? "Stockage persistant activé" : "Le navigateur a refusé (installer l'application aide souvent)."); }}>Demander le stockage persistant</Button>}
          <p className="mt-3 text-xs text-muted-foreground">Les données sont enregistrées dans IndexedDB sur cet appareil. Elles survivent à la fermeture et au redémarrage, mais peuvent être perdues si tu effaces les données du navigateur : fais des sauvegardes ZIP régulières.</p>
        </Section>

        <Section title={<span className="flex items-center gap-2"><Smartphone className="size-5 text-primary" />Installation sur Android</span>}>
          {standalone ? <p className="text-sm"><Pill tone="good">Installée</Pill> Tu utilises l'application installée.</p> : installEvt ? (
            <Button onClick={async () => { await installEvt.prompt(); const c = await installEvt.userChoice; if (c.outcome === "accepted") toast.success("Application installée"); setInstallEvt(null); }}>Installer Campus Companion</Button>
          ) : (
            <p className="text-sm text-muted-foreground">Dans Chrome sur Android : menu ⋮ → « Installer l'application » ou « Ajouter à l'écran d'accueil ». L'installation et le mode hors connexion fonctionnent sur la version publiée (pas dans l'aperçu de l'éditeur).</p>
          )}
        </Section>

        <Section id="donnees" title={<span className="flex items-center gap-2"><GraduationCap className="size-5 text-primary" />Données de démonstration</span>}>
          <p className="text-sm text-muted-foreground">Quelques matières, chapitres, révisions, événements et travaux fictifs pour découvrir l'application. Ils sont marqués comme démonstration et se suppriment sans toucher à tes propres données.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="outline" disabled={demoCount > 0} onClick={async () => { await loadDemo(); toast.success("Données de démonstration ajoutées"); }}><Plus className="size-4" />Charger la démo</Button>
            <Button variant="outline" disabled={demoCount === 0} onClick={async () => { const n = await removeDemo(); toast.success(`${n} élément(s) de démonstration supprimé(s)`); }}><Trash2 className="size-4" />Supprimer la démo</Button>
          </div>
        </Section>

        <Section title={<span className="flex items-center gap-2"><Cloud className="size-5 text-primary" />Synchronisation Google Drive</span>}>
          <Pill>Non configurée</Pill>
          <p className="mt-2 text-sm text-muted-foreground">La synchronisation nécessite un identifiant OAuth Google et l'autorisation d'accès à Drive, qui ne sont pas configurés. Aucune donnée n'est envoyée. En attendant, utilise l'export ZIP et enregistre le fichier dans Drive manuellement depuis ton téléphone.</p>
        </Section>

        <Section title={<span className="flex items-center gap-2"><Lock className="size-5 text-primary" />Confidentialité</span>}>
          <ul className="grid list-disc gap-1 pl-5 text-sm">
            <li>Toutes tes données restent sur cet appareil. Aucun compte, aucun serveur, aucun suivi publicitaire.</li>
            <li>Ne saisis jamais de données identifiantes de patients ni d'informations médicales confidentielles dans tes notes.</li>
            <li>Les sauvegardes exportées ne sont pas chiffrées : range-les dans un endroit sûr.</li>
          </ul>
        </Section>

        <Section title={<span className="flex items-center gap-2"><Info className="size-5 text-primary" />Version</span>}>
          <p className="text-sm">Campus Companion <b>{APP_VERSION}</b> — format de sauvegarde v3 et base locale versionnée (migration automatique des données existantes).</p>
          <p className="mt-1 text-xs text-muted-foreground">Les mises à jour de l'application conservent tes données locales : la base est versionnée et migrée sans effacement.</p>
        </Section>
      </div>
    </div>
  );
}

function StructureSection() {
  const years = useLiveQuery(() => db.academicYears.toArray(), []) ?? [];
  const semesters = useLiveQuery(() => db.semesters.toArray(), []) ?? [];
  const [y, setY] = useState({ label: "", university: "", faculty: "", department: "", level: "" });
  const [sem, setSem] = useState<Record<string, string>>({});
  return (
    <Section title={<span className="flex items-center gap-2"><GraduationCap className="size-5 text-primary" />Structure universitaire</span>}>
      <p className="mb-3 text-xs text-muted-foreground">Université → Faculté → Département → Année académique → Niveau → Semestre → Matière → Chapitre → Sous-chapitre. Chaque niveau est facultatif.</p>
      <form className="grid gap-2 sm:grid-cols-2" onSubmit={async (e) => { e.preventDefault(); if (!y.label.trim()) { toast.error("Indique l'année académique (ex. 2025-2026)"); return; } await db.academicYears.add(stamp({ ...y })); setY({ label: "", university: "", faculty: "", department: "", level: "" }); toast.success("Année ajoutée"); }}>
        <Input placeholder="Année académique * (2025-2026)" aria-label="Année académique" value={y.label} onChange={(e) => setY({ ...y, label: e.target.value })} />
        <Input placeholder="Niveau (L2, DFGSM2…)" aria-label="Niveau" value={y.level} onChange={(e) => setY({ ...y, level: e.target.value })} />
        <Input placeholder="Université" aria-label="Université" value={y.university} onChange={(e) => setY({ ...y, university: e.target.value })} />
        <Input placeholder="Faculté" aria-label="Faculté" value={y.faculty} onChange={(e) => setY({ ...y, faculty: e.target.value })} />
        <Input placeholder="Département" aria-label="Département" value={y.department} onChange={(e) => setY({ ...y, department: e.target.value })} />
        <Button type="submit"><Plus className="size-4" />Ajouter l'année</Button>
      </form>
      <div className="mt-4 grid gap-3">
        {years.map((yr) => (
          <div key={yr.id} className="rounded-xl border border-border p-3 text-sm">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0"><b>{yr.label}</b> {yr.level && <Pill>{yr.level}</Pill>}<div className="text-xs text-muted-foreground">{[yr.university, yr.faculty, yr.department].filter(Boolean).join(" › ") || "—"}</div></div>
              <Button size="icon" variant="ghost" aria-label={`Supprimer ${yr.label}`} onClick={async () => { if (!window.confirm("Supprimer cette année et ses semestres ? Les matières restent, sans semestre.")) return; const ids = semesters.filter((s) => s.academicYearId === yr.id).map((s) => s.id); await db.transaction("rw", db.academicYears, db.semesters, db.subjects, async () => { await db.academicYears.delete(yr.id); await db.semesters.bulkDelete(ids); await db.subjects.where("semesterId").anyOf(ids).modify({ semesterId: "" }); }); }}><Trash2 className="size-4" /></Button>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {semesters.filter((s) => s.academicYearId === yr.id).map((s) => (
                <span key={s.id} className="flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold">{s.label}<button type="button" aria-label={`Supprimer ${s.label}`} onClick={async () => { await db.semesters.delete(s.id); await db.subjects.where("semesterId").equals(s.id).modify({ semesterId: "" }); }}>×</button></span>
              ))}
            </div>
            <form className="mt-2 flex gap-2" onSubmit={async (e) => { e.preventDefault(); const l = (sem[yr.id] ?? "").trim(); if (!l) return; await db.semesters.add(stamp({ academicYearId: yr.id, label: l, startDate: "", endDate: "" })); setSem({ ...sem, [yr.id]: "" }); }}>
              <Input className="h-9" placeholder="Nouveau semestre (S1, S2…)" aria-label={`Nouveau semestre pour ${yr.label}`} value={sem[yr.id] ?? ""} onChange={(e) => setSem({ ...sem, [yr.id]: e.target.value })} />
              <Button size="sm" type="submit" variant="outline">Ajouter</Button>
            </form>
          </div>
        ))}
      </div>

    </Section>
  );
}
