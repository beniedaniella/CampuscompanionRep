import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { AlertCircle, BookOpen, CalendarDays, CalendarPlus, ClipboardList, FolderPlus, GraduationCap, Plus, RotateCcw, Sparkles, Wifi, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Section, EmptyState, Pill, Dot, ProgressBar } from "@/components/cc/ui";
import { QueueList } from "@/components/cc/QueueList";
import { ReviewDialog } from "@/components/cc/ReviewDialog";
import { SubjectDialog, TaskDialog, EventDialog, ChapterDialog } from "@/components/cc/forms";
import { useChapters, useEvents, useSubjectMap, useTasks, examMap } from "@/hooks/use-data";
import { useOnline } from "@/hooks/use-online";
import { useSettings } from "@/lib/settings";
import { buildQueue } from "@/lib/srs";
import { expandOccurrences } from "@/lib/agenda";
import { addDays, daysBetween, fmtDate, fmtLong, today } from "@/lib/dates";
import { db, statusLabel } from "@/lib/db";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Accueil — Campus Companion" },
      { name: "description", content: "Ton tableau de bord : révisions du jour, cours, échéances et progression." },
      { property: "og:title", content: "Campus Companion — Mon université organisée" },
      { property: "og:description", content: "Ton tableau de bord : révisions du jour, cours, échéances et progression." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

function greeting() {
  const h = new Date().getHours();
  return h < 5 ? "Bonne nuit" : h < 18 ? "Bonjour" : "Bonsoir";
}

function Home() {
  const settings = useSettings();
  const online = useOnline();
  const chapters = useChapters();
  const subjects = useSubjectMap();
  const events = useEvents();
  const tasks = useTasks();
  const t = today();
  const [reviewId, setReviewId] = useState<string | null>(null);
  const [dlg, setDlg] = useState<null | "subject" | "task" | "event" | "chapter">(null);
  const todayReviews = useLiveQuery(() => db.revisionHistory.where("date").equals(t).count(), [t]) ?? 0;

  const queue = useMemo(() => buildQueue(chapters, t, examMap(events, t)), [chapters, events, t]);
  const overdue = queue.filter((q) => q.bucket === "overdue");
  const dueToday = queue.filter((q) => q.bucket === "today");
  const examUrgent = queue.filter((q) => q.bucket === "exam");
  const upcoming = queue.filter((q) => q.bucket === "upcoming").slice(0, 4);
  const priority = [...overdue, ...dueToday, ...examUrgent];
  const newChapters = chapters.filter((c) => c.status === "non").sort((a, b) => b.priority - a.priority || a.order - b.order);
  const todayEvents = expandOccurrences(events, t, t);
  const upcomingExams = expandOccurrences(events.filter((e) => e.type === "Examen" || e.type === "Interrogation"), addDays(t, 1), addDays(t, 60)).filter((o) => !o.cancelled).slice(0, 4);
  const openTasks = tasks.filter((x) => x.status !== "done").sort((a, b) => (a.dueDate || "9999").localeCompare(b.dueDate || "9999"));
  const soonTasks = openTasks.filter((x) => x.dueDate && daysBetween(t, x.dueDate) <= 7);
  const recent = chapters.filter((c) => c.status !== "non").sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 4);
  const mastered = chapters.filter((c) => c.status === "mastered" || c.status === "understood").length;
  const pct = chapters.length ? Math.round((mastered / chapters.length) * 100) : 0;
  const studied = chapters.filter((c) => c.status !== "non").length;
  const isEmpty = subjects.size === 0;

  return (
    <div className="grid grid-cols-1 gap-5">
      <div className="rounded-3xl bg-hero p-5 shadow-soft sm:p-7">
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <span className="capitalize">{fmtLong(t)}</span>
          <Pill tone={online ? "good" : "warn"}>{online ? <Wifi className="size-3" /> : <WifiOff className="size-3" />} {online ? "En ligne" : "Hors connexion"}</Pill>
        </div>
        <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">
          {greeting()}
          {settings.profile.name ? `, ${settings.profile.name}` : ""} ✨
        </h1>
        <p className="mt-1 text-muted-foreground">
          {priority.length > 0
            ? `${priority.length} révision(s) prioritaire(s) t'attendent avant les nouveaux apprentissages.`
            : isEmpty
              ? "Bienvenue dans ton espace universitaire. Commence par créer ta première matière."
              : "Tu es à jour dans tes révisions. Bon moment pour avancer sur un nouveau chapitre."}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button onClick={() => setDlg("subject")}><FolderPlus className="size-4" />Matière</Button>
          <Button variant="secondary" onClick={() => (subjects.size ? setDlg("chapter") : setDlg("subject"))}><Plus className="size-4" />Chapitre</Button>
          <Button variant="secondary" onClick={() => setDlg("task")}><ClipboardList className="size-4" />Travail</Button>
          <Button variant="secondary" onClick={() => setDlg("event")}><CalendarPlus className="size-4" />Événement</Button>
        </div>
      </div>

      {isEmpty && (
        <Section>
          <EmptyState
            icon={<Sparkles />}
            title="Ton espace est vide pour l'instant"
            text="Crée tes matières et chapitres, ou charge des données de démonstration pour découvrir l'application (supprimables en un clic dans Paramètres)."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button onClick={() => setDlg("subject")}>Créer une matière</Button>
                <Button variant="outline" asChild><Link to="/parametres" hash="donnees">Données de démonstration</Link></Button>
              </div>
            }
          />
        </Section>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Section
          className="border-primary/30 lg:col-span-2"
          title={<span className="flex items-center gap-2"><RotateCcw className="size-5 text-primary" />Mes révisions du jour</span>}
          action={<Button size="sm" variant="ghost" asChild><Link to="/revisions">Tout voir</Link></Button>}
        >
          <div className="mb-3 flex flex-wrap gap-2">
            <Pill tone="danger">{overdue.length} en retard</Pill>
            <Pill tone="highlight">{dueToday.length} aujourd'hui</Pill>
            <Pill tone="warn">{examUrgent.length} avant examen</Pill>
            <Pill tone="good">{todayReviews} faite(s) aujourd'hui / objectif {settings.dailyTarget}</Pill>
          </div>
          {priority.length ? (
            <>
              <p className="mb-1 text-xs text-muted-foreground">Ordre de travail conseillé : en retard → du jour → examens proches.</p>
              <QueueList items={priority.slice(0, 6)} subjects={subjects} onReview={setReviewId} />
              {priority.length > 6 && <p className="mt-2 text-xs text-muted-foreground">+ {priority.length - 6} autre(s) dans Révisions.</p>}
            </>
          ) : (
            <EmptyState icon={<RotateCcw />} title="Aucune révision due" text="Les chapitres étudiés apparaîtront ici le jour où leur révision est prévue." />
          )}
        </Section>

        <Section title="Progression">
          <div className="font-display text-4xl font-semibold">{pct}%</div>
          <p className="text-xs text-muted-foreground">chapitres compris ou maîtrisés ({mastered}/{chapters.length})</p>
          <ProgressBar value={pct} className="mt-3" />
          <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
            <div className="rounded-xl bg-muted p-3"><div className="text-xs text-muted-foreground">Matières</div><div className="text-xl font-bold">{subjects.size}</div></div>
            <div className="rounded-xl bg-muted p-3"><div className="text-xs text-muted-foreground">Étudiés</div><div className="text-xl font-bold">{studied}</div></div>
            <div className="rounded-xl bg-muted p-3"><div className="text-xs text-muted-foreground">Travaux ouverts</div><div className="text-xl font-bold">{openTasks.length}</div></div>
            <div className="rounded-xl bg-muted p-3"><div className="text-xs text-muted-foreground">Non commencés</div><div className="text-xl font-bold">{newChapters.length}</div></div>
          </div>
          <Button variant="ghost" size="sm" className="mt-2" asChild><Link to="/statistiques">Statistiques détaillées</Link></Button>
        </Section>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Section title={<span className="flex items-center gap-2"><GraduationCap className="size-5 text-primary" />Nouveaux apprentissages</span>}>
          {priority.length > 0 && (
            <div className="mb-3 flex gap-2 rounded-xl bg-warning/12 p-3 text-xs text-warning">
              <AlertCircle className="size-4 shrink-0" />
              <span>Il te reste {priority.length} révision(s) prioritaire(s). Tu peux commencer un nouveau chapitre, mais réviser d'abord protège tes acquis.</span>
            </div>
          )}
          {newChapters.length ? (
            <ul className="divide-y divide-border">
              {newChapters.slice(0, settings.newPerDay + 2).map((c) => (
                <li key={c.id} className="py-2.5">
                  <Link to="/chapitre/$chapterId" params={{ chapterId: c.id }} className="font-semibold hover:underline">{c.title}</Link>
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><Dot color={subjects.get(c.subjectId)?.color ?? "#999"} />{subjects.get(c.subjectId)?.name}</div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Aucun chapitre « non commencé ».</p>
          )}
        </Section>

        <Section title={<span className="flex items-center gap-2"><CalendarDays className="size-5 text-primary" />Cours du jour</span>} action={<Button size="sm" variant="ghost" asChild><Link to="/agenda" search={{ view: undefined }}>Agenda</Link></Button>}>
          {todayEvents.length ? (
            <ul className="grid gap-2">
              {todayEvents.map((o) => (
                <li key={o.event.id + o.date} className="flex items-start gap-3 rounded-xl border border-border p-2.5" style={{ borderLeft: `4px solid ${o.event.color}` }}>
                  <div className="w-12 shrink-0 text-xs font-bold">{o.event.startTime || "—"}</div>
                  <div className="min-w-0">
                    <div className={o.cancelled ? "font-semibold line-through" : "font-semibold"}>{o.event.title}</div>
                    <div className="text-xs text-muted-foreground">{o.event.type}{o.event.location ? ` · ${o.event.location}` : ""}{o.cancelled ? " · annulé" : ""}</div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Rien de prévu aujourd'hui.</p>
          )}
          {upcomingExams.length > 0 && (
            <div className="mt-4">
              <div className="mb-1 text-xs font-bold uppercase text-muted-foreground">Examens à venir</div>
              {upcomingExams.map((o) => (
                <div key={o.event.id + o.date} className="flex justify-between gap-2 py-1 text-sm">
                  <span className="truncate">{o.event.title}</span>
                  <Pill tone="warn">J-{daysBetween(t, o.date)}</Pill>
                </div>
              ))}
            </div>
          )}
        </Section>

        <Section title={<span className="flex items-center gap-2"><ClipboardList className="size-5 text-primary" />Travaux & échéances</span>} action={<Button size="sm" variant="ghost" asChild><Link to="/travaux">Travaux</Link></Button>}>
          {openTasks.length ? (
            <ul className="divide-y divide-border">
              {openTasks.slice(0, 5).map((x) => {
                const late = x.dueDate && x.dueDate < t;
                return (
                  <li key={x.id} className="flex items-center justify-between gap-2 py-2">
                    <div className="min-w-0">
                      <div className="truncate font-semibold">{x.title}</div>
                      <div className="text-xs text-muted-foreground">{x.type}</div>
                    </div>
                    <Pill tone={late ? "danger" : soonTasks.includes(x) ? "warn" : "muted"}>{x.dueDate ? (late ? "En retard" : fmtDate(x.dueDate, { day: "numeric", month: "short" })) : "Sans date"}</Pill>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Aucun travail en cours.</p>
          )}
        </Section>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Section title="Prochaines révisions">
          {upcoming.length ? <QueueList items={upcoming} subjects={subjects} onReview={setReviewId} compact /> : <p className="text-sm text-muted-foreground">Aucune révision programmée.</p>}
        </Section>
        <Section title={<span className="flex items-center gap-2"><BookOpen className="size-5 text-primary" />Chapitres récemment étudiés</span>}>
          {recent.length ? (
            <ul className="divide-y divide-border">
              {recent.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-2 py-2">
                  <Link to="/chapitre/$chapterId" params={{ chapterId: c.id }} className="min-w-0 truncate font-semibold hover:underline">{c.title}</Link>
                  <Pill>{statusLabel(c.status)}</Pill>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Aucun chapitre étudié pour l'instant.</p>
          )}
        </Section>
      </div>

      <ReviewDialog chapterId={reviewId} onClose={() => setReviewId(null)} />
      <SubjectDialog open={dlg === "subject"} onOpenChange={(o) => !o && setDlg(null)} />
      <ChapterDialog open={dlg === "chapter"} onOpenChange={(o) => !o && setDlg(null)} />
      <TaskDialog open={dlg === "task"} onOpenChange={(o) => !o && setDlg(null)} />
      <EventDialog open={dlg === "event"} onOpenChange={(o) => !o && setDlg(null)} />
    </div>
  );
}
