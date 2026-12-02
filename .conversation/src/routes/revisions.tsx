import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Info, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader, Section, EmptyState, Pill, Dot, selectCls } from "@/components/cc/ui";
import { QueueList } from "@/components/cc/QueueList";
import { ReviewDialog } from "@/components/cc/ReviewDialog";
import { RescheduleDialog } from "@/components/cc/RescheduleDialog";
import { useChapters, useEvents, useSubjectMap, examMap } from "@/hooks/use-data";
import { buildQueue, RATINGS } from "@/lib/srs";
import { db, type Chapter } from "@/lib/db";
import { fmtDate, today } from "@/lib/dates";
import { useSettings } from "@/lib/settings";

export const Route = createFileRoute("/revisions")({
  head: () => ({
    meta: [
      { title: "Révisions — Campus Companion" },
      { name: "description", content: "File de révisions par priorité, répétition espacée et historique des séances." },
      { property: "og:title", content: "Révisions — Campus Companion" },
      { property: "og:description", content: "File de révisions par priorité, répétition espacée et historique des séances." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Revisions,
});

function Revisions() {
  const chapters = useChapters();
  const events = useEvents();
  const subjects = useSubjectMap();
  const settings = useSettings();
  const t = today();
  const history = useLiveQuery(() => db.revisionHistory.orderBy("date").reverse().toArray(), []) ?? [];
  const [reviewId, setReviewId] = useState<string | null>(null);
  const [resched, setResched] = useState<Chapter | null>(null);
  const [subjectFilter, setSubjectFilter] = useState("");

  const filtered = subjectFilter ? chapters.filter((c) => c.subjectId === subjectFilter) : chapters;
  const queue = useMemo(() => buildQueue(filtered, t, examMap(events, t)), [filtered, events, t]);
  const overdue = queue.filter((q) => q.bucket === "overdue");
  const due = queue.filter((q) => q.bucket === "today");
  const exam = queue.filter((q) => q.bucket === "exam");
  const upcoming = queue.filter((q) => q.bucket === "upcoming");
  const newOnes = filtered.filter((c) => c.status === "non" || (!c.nextReview && c.status === "progress"));
  const doneToday = history.filter((h) => h.date === t);
  const hist = subjectFilter ? history.filter((h) => h.subjectId === subjectFilter) : history;
  const openResched = (id: string) => setResched(chapters.find((c) => c.id === id) ?? null);

  return (
    <div>
      <PageHeader
        title="Révisions"
        subtitle="Répétition espacée : révise au bon moment pour consolider tes connaissances."
        actions={
          <select aria-label="Filtrer par matière" className={`${selectCls} w-44`} value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)}>
            <option value="">Toutes les matières</option>
            {Array.from(subjects.values()).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        }
      />
      <div className="mb-5 flex gap-3 rounded-2xl border border-border bg-secondary/50 p-4 text-sm">
        <Info className="mt-0.5 size-5 shrink-0 text-primary" />
        <p>
          Ordre conseillé : <b>{overdue.length} en retard</b> → <b>{due.length} aujourd'hui</b> → <b>{exam.length} avant un examen proche</b>, puis les nouveaux chapitres.
          Tu restes libre de commencer un nouveau chapitre, mais réviser d'abord évite l'accumulation. Objectif du jour : {doneToday.length}/{settings.dailyTarget}.
        </p>
      </div>

      <Tabs defaultValue="dues">
        <TabsList className="flex h-auto w-full justify-start overflow-x-auto">
          <TabsTrigger value="dues">Révisions dues ({overdue.length + due.length + exam.length})</TabsTrigger>
          <TabsTrigger value="retard">En retard ({overdue.length})</TabsTrigger>
          <TabsTrigger value="nouveaux">Nouveaux chapitres ({newOnes.length})</TabsTrigger>
          <TabsTrigger value="avenir">À venir ({upcoming.length})</TabsTrigger>
          <TabsTrigger value="terminees">Terminées ({doneToday.length})</TabsTrigger>
          <TabsTrigger value="historique">Historique</TabsTrigger>
        </TabsList>

        <TabsContent value="dues" className="mt-4 grid gap-4">
          {[["1. Révisions en retard", overdue], ["2. Révisions dues aujourd'hui", due], ["3. Urgentes : examen proche (≤ 7 jours)", exam]].map(([title, items]) => (
            <Section key={title as string} title={`${title as string} · ${(items as typeof queue).length}`}>
              {(items as typeof queue).length ? <QueueList items={items as typeof queue} subjects={subjects} onReview={setReviewId} onReschedule={openResched} /> : <p className="text-sm text-muted-foreground">Rien ici.</p>}
            </Section>
          ))}
          <Section title={`4. À venir · ${upcoming.length}`}>
            {upcoming.length ? <QueueList items={upcoming.slice(0, 5)} subjects={subjects} onReview={setReviewId} onReschedule={openResched} /> : <p className="text-sm text-muted-foreground">Aucune révision programmée.</p>}
          </Section>
        </TabsContent>

        <TabsContent value="retard" className="mt-4">
          <Section>{overdue.length ? <QueueList items={overdue} subjects={subjects} onReview={setReviewId} onReschedule={openResched} /> : <EmptyState icon={<RotateCcw />} title="Aucun retard" text="Bravo, tu es à jour !" />}</Section>
        </TabsContent>

        <TabsContent value="nouveaux" className="mt-4">
          <Section>
            {overdue.length + due.length > 0 && <p className="mb-3 rounded-xl bg-warning/12 p-3 text-sm text-warning">{overdue.length + due.length} révision(s) restent dues aujourd'hui : pense à les faire avant de commencer un nouveau chapitre.</p>}
            {newOnes.length ? (
              <ul className="divide-y divide-border">
                {newOnes.map((c) => (
                  <li key={c.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-2.5">
                    <div className="min-w-0">
                      <div className="truncate font-semibold">{c.title}</div>
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><Dot color={subjects.get(c.subjectId)?.color ?? "#999"} />{subjects.get(c.subjectId)?.name}</div>
                    </div>
                    <Button size="sm" variant="outline" asChild><Link to="/chapitre/$chapterId" params={{ chapterId: c.id }}>Étudier</Link></Button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">Aucun nouveau chapitre en attente.</p>
            )}
          </Section>
        </TabsContent>

        <TabsContent value="avenir" className="mt-4">
          <Section>{upcoming.length ? <QueueList items={upcoming} subjects={subjects} onReview={setReviewId} onReschedule={openResched} /> : <p className="text-sm text-muted-foreground">Aucune révision programmée.</p>}</Section>
        </TabsContent>

        <TabsContent value="terminees" className="mt-4">
          <Section title="Séances terminées aujourd'hui"><HistoryList items={doneToday} subjects={subjects} /></Section>
        </TabsContent>

        <TabsContent value="historique" className="mt-4">
          <Section title={`Historique complet (${hist.length})`}><HistoryList items={hist} subjects={subjects} /></Section>
        </TabsContent>
      </Tabs>

      <ReviewDialog chapterId={reviewId} onClose={() => setReviewId(null)} />
      <RescheduleDialog chapter={resched} onClose={() => setResched(null)} />
    </div>
  );
}

function HistoryList({ items, subjects }: { items: { id: string; chapterId: string; chapterTitle: string; subjectId: string; date: string; duration: number; rating: number; nextReview: string; difficulties: string; notes: string }[]; subjects: Map<string, { name: string; color: string }> }) {
  if (!items.length) return <p className="text-sm text-muted-foreground">Pas encore de séance.</p>;
  return (
    <ul className="divide-y divide-border">
      {items.map((h) => (
        <li key={h.id} className="py-2.5 text-sm">
          <div className="flex flex-wrap items-center gap-1.5">
            <Link to="/chapitre/$chapterId" params={{ chapterId: h.chapterId }} className="font-semibold hover:underline">{h.chapterTitle}</Link>
            <Pill tone={h.rating >= 3 ? "good" : h.rating === 2 ? "warn" : "danger"}>{RATINGS[h.rating]?.short}</Pill>
          </div>
          <div className="text-xs text-muted-foreground">{subjects.get(h.subjectId)?.name ?? "—"} · {fmtDate(h.date)} · {h.duration} min · prochaine échéance : {fmtDate(h.nextReview)}</div>
          {h.difficulties && <div className="text-xs">Difficultés : {h.difficulties}</div>}
        </li>
      ))}
    </ul>
  );
}
