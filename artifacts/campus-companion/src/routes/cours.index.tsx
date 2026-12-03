import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { BookOpen, FolderPlus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader, Section, EmptyState, Dot, Pill, ProgressBar } from "@/components/cc/ui";
import { SubjectDialog } from "@/components/cc/forms";
import { useChapters, useSubjects } from "@/hooks/use-data";
import { db, statusLabel, type Semester } from "@/lib/db";

export const Route = createFileRoute("/cours/")({
  head: () => ({
    meta: [
      { title: "Mes cours — Campus Companion" },
      { name: "description", content: "Matières, chapitres et contenus de cours organisés par semestre." },
      { property: "og:title", content: "Mes cours — Campus Companion" },
      { property: "og:description", content: "Matières, chapitres et contenus de cours organisés par semestre." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Courses,
});

function snippet(text: string, q: string) {
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  if (i < 0) return "";
  return (i > 40 ? "…" : "") + text.slice(Math.max(0, i - 40), i + q.length + 60) + "…";
}

function Courses() {
  const subjects = useSubjects();
  const chapters = useChapters();
  const semesters = useLiveQuery(() => db.semesters.toArray(), [], [] as Semester[]);
  const years = useLiveQuery(() => db.academicYears.toArray(), []) ?? [];
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);

  const results = useMemo(() => {
    if (q.trim().length < 2) return [];
    const s = q.toLowerCase();
    return chapters
      .filter((c) => c.title.toLowerCase().includes(s) || c.contentText.toLowerCase().includes(s) || c.notes.toLowerCase().includes(s) || c.objectives.toLowerCase().includes(s))
      .slice(0, 30);
  }, [q, chapters]);

  const groups = useMemo(() => {
    const g = new Map<string, typeof subjects>();
    for (const s of subjects) {
      const k = s.semesterId && semesters.some((x) => x.id === s.semesterId) ? s.semesterId : "";
      g.set(k, [...(g.get(k) ?? []), s]);
    }
    return Array.from(g.entries()).sort((a, b) => (a[0] === "" ? 1 : b[0] === "" ? -1 : 0));
  }, [subjects, semesters]);

  const semLabel = (id: string) => {
    const s = semesters.find((x) => x.id === id);
    if (!s) return "Sans semestre";
    const y = years.find((x) => x.id === s.academicYearId);
    return [y?.university, y?.faculty, y?.department, y?.label, y?.level, s.label].filter(Boolean).join(" › ");
  };

  return (
    <div>
      <PageHeader title="Mes cours" subtitle="Organise tes matières, chapitres et contenus." actions={<Button onClick={() => setOpen(true)}><FolderPlus className="size-4" />Matière</Button>} />
      <div className="relative mb-5">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher dans les titres et le contenu des chapitres…" className="h-11 pl-9" aria-label="Rechercher dans les chapitres" />
      </div>

      {q.trim().length >= 2 && (
        <Section title={`Résultats (${results.length})`} className="mb-5">
          {results.length ? (
            <ul className="divide-y divide-border">
              {results.map((c) => (
                <li key={c.id} className="py-2.5">
                  <Link to="/chapitre/$chapterId" params={{ chapterId: c.id }} className="font-semibold hover:underline">{c.title}</Link>
                  <div className="text-xs text-muted-foreground">{subjects.find((s) => s.id === c.subjectId)?.name}</div>
                  {snippet(c.contentText || c.notes, q) && <p className="mt-1 text-sm text-muted-foreground">{snippet(c.contentText || c.notes, q)}</p>}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Aucun chapitre ne contient « {q} ».</p>
          )}
        </Section>
      )}

      {subjects.length === 0 ? (
        <Section><EmptyState icon={<BookOpen />} title="Aucune matière enregistrée" text="Crée ta première matière pour y ajouter des chapitres et leur contenu." action={<Button onClick={() => setOpen(true)}>Créer une matière</Button>} /></Section>
      ) : (
        <div className="grid gap-6">
          {groups.map(([semId, list]) => (
            <div key={semId || "none"}>
              <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-muted-foreground">{semLabel(semId)}</h2>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {list.map((s) => {
                  const ch = chapters.filter((c) => c.subjectId === s.id);
                  const ok = ch.filter((c) => c.status === "understood" || c.status === "mastered").length;
                  const pct = ch.length ? Math.round((ok / ch.length) * 100) : 0;
                  return (
                    <Link key={s.id} to="/cours/$subjectId" params={{ subjectId: s.id }} className="group rounded-2xl border border-border bg-card p-4 shadow-soft transition-transform hover:-translate-y-0.5" style={{ borderTop: `5px solid ${s.color}` }}>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="truncate text-lg font-semibold">{s.name}</h3>
                          <p className="truncate text-xs text-muted-foreground">{[s.code, s.teacher, s.level].filter(Boolean).join(" · ") || "Aucun détail"}</p>
                        </div>
                        <Dot color={s.color} className="mt-2 size-3" />
                      </div>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        <Pill>{ch.length} chapitre(s)</Pill>
                        {ch.filter((c) => c.status === "review").length > 0 && <Pill tone="warn">{ch.filter((c) => c.status === "review").length} à réviser</Pill>}
                      </div>
                      <ProgressBar value={pct} className="mt-3" />
                      <div className="mt-1 text-xs text-muted-foreground">{pct}% compris ou maîtrisés</div>
                      {ch.slice(0, 3).map((c) => (
                        <div key={c.id} className="mt-2 flex justify-between gap-2 text-sm">
                          <span className="truncate">{c.title}</span>
                          <span className="shrink-0 text-xs text-muted-foreground">{statusLabel(c.status)}</span>
                        </div>
                      ))}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
      <SubjectDialog open={open} onOpenChange={setOpen} />
    </div>
  );
}
