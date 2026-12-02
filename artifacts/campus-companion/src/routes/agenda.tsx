import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Bell, ChevronLeft, ChevronRight, MapPin, Pencil, Plus, Trash2, Ban, User } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader, Section, EmptyState, Pill } from "@/components/cc/ui";
import { EventDialog } from "@/components/cc/forms";
import { ExamDialog } from "@/components/cc/ExamDialog";
import { useChapters, useEvents, useSubjectMap, useSubjects } from "@/hooks/use-data";
import { expandOccurrences, type Occurrence } from "@/lib/agenda";
import { addDays, addMonths, dateKey, fmtDate, fmtLong, startOfWeek, today } from "@/lib/dates";
import { db, touch, uid, type CalendarEvent, type Exam } from "@/lib/db";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/agenda")({
  validateSearch: (search: Record<string, unknown>) => ({
    view: search.view === "examens" ? "examens" as const : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Agenda — Campus Companion" },
      { name: "description", content: "Cours, TP, stages, examens et rendez-vous en vue jour, semaine ou mois." },
      { property: "og:title", content: "Agenda — Campus Companion" },
      { property: "og:description", content: "Cours, TP, stages, examens et rendez-vous en vue jour, semaine ou mois." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Agenda,
});

type View = "jour" | "semaine" | "mois" | "examens";
const WEEKDAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

function Agenda() {
  const search = Route.useSearch();
  const events = useEvents();
  const subjects = useSubjectMap();
  const subjectList = useSubjects();
  const chapters = useChapters();
  const exams = useLiveQuery(() => db.exams.orderBy("date").toArray(), []) ?? [];
  const [view, setView] = useState<View>(search.view ?? "semaine");
  const [cursor, setCursor] = useState(today());
  const [selected, setSelected] = useState(today());
  const [dlg, setDlg] = useState<{ open: boolean; event?: CalendarEvent | undefined; date?: string; single?: { seriesId: string; date: string } }>({ open: false });
  const [examDlg, setExamDlg] = useState<{ open: boolean; exam?: Exam }>({ open: false });
  const [detail, setDetail] = useState<Occurrence | null>(null);

  const range = useMemo(() => {
    if (view === "examens") return [cursor, cursor] as const;
    if (view === "jour") return [cursor, cursor] as const;
    if (view === "semaine") return [startOfWeek(cursor), addDays(startOfWeek(cursor), 6)] as const;
    const first = cursor.slice(0, 8) + "01";
    const start = startOfWeek(first);
    return [start, addDays(start, 41)] as const;
  }, [view, cursor]);
  const occ = useMemo(() => expandOccurrences(events, range[0], range[1]), [events, range]);
  const byDay = (d: string) => occ.filter((o) => o.date === d);
  const move = (n: number) => setCursor(view === "jour" ? addDays(cursor, n) : view === "semaine" ? addDays(cursor, 7 * n) : addMonths(cursor, n));
  const title = view === "jour" ? fmtLong(cursor) : view === "semaine" ? `Semaine du ${fmtDate(range[0], { day: "numeric", month: "long" })}` : new Date(cursor + "T12:00:00").toLocaleDateString("fr-FR", { month: "long", year: "numeric" });

  const deleteExam = async (exam: Exam) => {
    if (!window.confirm(`Supprimer « ${exam.title || "cet examen"} » de l'agenda ?`)) return;
    await db.transaction("rw", db.exams, db.events, async () => {
      await db.exams.delete(exam.id);
      if (exam.eventId) await db.events.delete(exam.eventId);
    });
    toast.success("Examen supprimé de l’agenda");
  };

  useEffect(() => {
    if (search.view) setView(search.view);
  }, [search.view]);

  const OccCard = ({ o }: { o: Occurrence }) => {
    const s = subjects.get(o.event.subjectId);
    return (
      <button type="button" onClick={() => setDetail(o)} className={cn("w-full rounded-xl border border-border bg-card p-2.5 text-left text-sm shadow-soft", o.cancelled && "opacity-60")} style={{ borderLeft: `4px solid ${o.event.color}` }}>
        <div className="flex items-center justify-between gap-2">
          <span className={cn("truncate font-semibold", o.cancelled && "line-through")}>{o.event.title}</span>
          <span className="shrink-0 text-xs font-bold text-muted-foreground">{o.event.startTime}{o.event.endTime ? `–${o.event.endTime}` : ""}</span>
        </div>
        <div className="mt-0.5 flex flex-wrap gap-x-2 text-xs text-muted-foreground">
          <span>{o.event.type}</span>
          {s && <span>· {s.name}</span>}
          {o.event.location && <span>· {o.event.location}</span>}
          {o.cancelled && <span className="font-bold text-destructive">· Annulé</span>}
          {!o.cancelled && o.event.status === "modified" && <span className="font-bold text-warning">· Modifié</span>}
        </div>
      </button>
    );
  };

  return (
    <div>
      <PageHeader title="Agenda" subtitle="Cours, examens, stages et événements." actions={view === "examens" ? <Button onClick={() => setExamDlg({ open: true })}><Plus className="size-4" />Examen</Button> : <Button onClick={() => setDlg({ open: true, date: view === "mois" ? selected : cursor })}><Plus className="size-4" />Événement</Button>} />
      {view !== "examens" && <h2 className="mb-2 truncate text-lg font-semibold capitalize">{title}</h2>}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          {view !== "examens" && <>
            <Button size="icon" variant="outline" aria-label="Précédent" onClick={() => move(-1)}><ChevronLeft className="size-4" /></Button>
            <Button size="icon" variant="outline" aria-label="Suivant" onClick={() => move(1)}><ChevronRight className="size-4" /></Button>
            <Button size="sm" variant="ghost" onClick={() => { setCursor(today()); setSelected(today()); }}>Aujourd'hui</Button>
          </>}
        </div>
        <Tabs value={view} onValueChange={(v) => setView(v as View)}>
          <TabsList>
            <TabsTrigger value="jour">Jour</TabsTrigger>
            <TabsTrigger value="semaine">Semaine</TabsTrigger>
            <TabsTrigger value="mois">Mois</TabsTrigger>
            <TabsTrigger value="examens">Examens ({exams.length})</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {view === "examens" && (
        <div className="grid gap-3">
          {exams.length ? exams.map((exam) => {
            const examSubject = subjects.get(exam.subjectId);
            const examChapters = exam.chapterIds
              .map((id) => chapters.find((chapter) => chapter.id === id)?.title)
              .filter((name): name is string => Boolean(name));
            const daysAway = (new Date(`${exam.date}T12:00:00`).getTime() - new Date(`${today()}T12:00:00`).getTime()) / 86400000;
            return (
              <article key={exam.id} className="rounded-2xl border border-border bg-card p-4 shadow-soft" style={{ borderLeft: `4px solid ${examSubject?.color ?? "#829BD0"}` }}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-lg font-semibold">{exam.title || "Examen"}</h2>
                    <p className="mt-1 text-base text-muted-foreground">
                      {examSubject?.name ?? "Matière non définie"} · {fmtDate(exam.date)} · coefficient {exam.coefficient || 1}
                    </p>
                  </div>
                  <Pill tone={daysAway < 0 ? "danger" : daysAway <= 7 ? "warn" : "muted"}>
                    {daysAway < 0 ? `${Math.abs(Math.ceil(daysAway))} j de retard` : daysAway === 0 ? "Aujourd’hui" : `J-${Math.ceil(daysAway)}`}
                  </Pill>
                </div>
                {examChapters.length > 0 && (
                  <p className="mt-3 text-base">
                    <span className="font-semibold">Chapitres à couvrir :</span> {examChapters.join(", ")}
                  </p>
                )}
                {exam.notes && <p className="mt-2 whitespace-pre-wrap text-base text-muted-foreground">{exam.notes}</p>}
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => setExamDlg({ open: true, exam })}><Pencil className="size-4" />Modifier</Button>
                  <Button size="sm" variant="outline" asChild><Link to="/notes">Saisir une note</Link></Button>
                  <Button size="sm" variant="ghost" onClick={() => void deleteExam(exam)}><Trash2 className="size-4" />Supprimer</Button>
                </div>
              </article>
            );
          }) : (
            <Section>
              <EmptyState title="Aucun examen enregistré" text="Ajoute une échéance d’examen pour la retrouver dans l’agenda et prioriser les chapitres associés." action={<Button onClick={() => setExamDlg({ open: true })}><Plus className="size-4" />Ajouter un examen</Button>} />
            </Section>
          )}
        </div>
      )}

      {view === "jour" && (
        <Section>
          {byDay(cursor).length ? <div className="grid gap-2">{byDay(cursor).map((o) => <OccCard key={o.event.id + o.date} o={o} />)}</div> : <EmptyState title="Aucun événement ce jour" action={<Button variant="outline" onClick={() => setDlg({ open: true, date: cursor })}>Ajouter</Button>} />}
        </Section>
      )}

      {view === "semaine" && (
        <div className="grid gap-3 md:grid-cols-7">
          {Array.from({ length: 7 }, (_, i) => addDays(range[0], i)).map((d, i) => (
            <div key={d} className={cn("rounded-2xl border border-border bg-card/60 p-2", d === today() && "border-primary ring-2 ring-primary/20")}>
              <button type="button" onClick={() => { setCursor(d); setView("jour"); }} className="mb-2 flex w-full items-baseline justify-between px-1 text-left">
                <span className="text-xs font-bold uppercase text-muted-foreground">{WEEKDAYS[i]}</span>
                <span className="font-display text-lg font-semibold">{Number(d.slice(8))}</span>
              </button>
              <div className="grid gap-1.5">
                {byDay(d).map((o) => <OccCard key={o.event.id + o.date} o={o} />)}
                {!byDay(d).length && <button type="button" onClick={() => setDlg({ open: true, date: d })} className="rounded-lg py-2 text-xs text-muted-foreground hover:bg-muted">+ Ajouter</button>}
              </div>
            </div>
          ))}
        </div>
      )}

      {view === "mois" && (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <div className="rounded-2xl border border-border bg-card p-2 shadow-soft sm:p-3">
            <div className="mb-1 grid grid-cols-7 text-center text-[11px] font-bold uppercase text-muted-foreground">{WEEKDAYS.map((w) => <div key={w}>{w}</div>)}</div>
            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: 42 }, (_, i) => addDays(range[0], i)).map((d) => {
                const list = byDay(d);
                const inMonth = d.slice(0, 7) === cursor.slice(0, 7);
                return (
                  <button key={d} type="button" onClick={() => setSelected(d)} aria-label={`${fmtDate(d)} : ${list.length} événement(s)`} className={cn("flex aspect-square flex-col items-center justify-start rounded-xl p-1 text-sm sm:aspect-auto sm:min-h-20 sm:items-stretch", !inMonth && "opacity-40", selected === d ? "bg-primary text-primary-foreground" : d === today() ? "bg-secondary" : "hover:bg-muted")}>
                    <span className="font-semibold sm:text-left">{Number(d.slice(8))}</span>
                    <div className="mt-0.5 flex flex-wrap justify-center gap-0.5 sm:hidden">{list.slice(0, 3).map((o) => <span key={o.event.id} className="size-1.5 rounded-full" style={{ backgroundColor: o.event.color }} />)}</div>
                    <div className="hidden w-full gap-0.5 sm:grid">
                      {list.slice(0, 2).map((o) => <span key={o.event.id} className={cn("truncate rounded px-1 text-left text-[10px] font-semibold", o.cancelled && "line-through")} style={{ backgroundColor: o.event.color + "33" }}>{o.event.title}</span>)}
                      {list.length > 2 && <span className="text-[10px]">+{list.length - 2}</span>}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
          <Section title={fmtLong(selected)} action={<Button size="sm" variant="outline" onClick={() => setDlg({ open: true, date: selected })}><Plus className="size-4" /></Button>}>
            {byDay(selected).length ? <div className="grid gap-2">{byDay(selected).map((o) => <OccCard key={o.event.id + o.date} o={o} />)}</div> : <p className="text-sm text-muted-foreground">Aucun événement.</p>}
          </Section>
        </div>
      )}

      {detail && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-foreground/30 p-3 sm:items-center" onClick={() => setDetail(null)}>
          <div role="dialog" aria-label={detail.event.title} className="w-full max-w-md rounded-3xl bg-card p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex flex-wrap gap-1.5"><Pill tone="primary">{detail.event.type}</Pill>{detail.cancelled && <Pill tone="danger">Annulé</Pill>}{detail.event.status === "modified" && <Pill tone="warn">Modifié</Pill>}{detail.event.recurrence !== "none" && <Pill>Récurrent</Pill>}</div>
            <h3 className={cn("mt-2 text-xl font-semibold", detail.cancelled && "line-through")}>{detail.event.title}</h3>
            <p className="text-sm text-muted-foreground capitalize">{fmtLong(detail.date)} {detail.event.startTime && `· ${detail.event.startTime}${detail.event.endTime ? "–" + detail.event.endTime : ""}`}</p>
            <div className="mt-3 grid gap-1.5 text-sm">
              {detail.event.location && <div className="flex items-center gap-2"><MapPin className="size-4 text-muted-foreground" />{detail.event.location}</div>}
              {detail.event.teacher && <div className="flex items-center gap-2"><User className="size-4 text-muted-foreground" />{detail.event.teacher}</div>}
              {subjects.get(detail.event.subjectId) && <div>Matière : {subjects.get(detail.event.subjectId)?.name}</div>}
              {detail.event.reminders.length > 0 && <div className="flex items-center gap-2"><Bell className="size-4 text-muted-foreground" />{detail.event.reminders.length} rappel(s)</div>}
              {detail.event.description && <p className="whitespace-pre-wrap">{detail.event.description}</p>}
              {detail.event.notes && <p className="whitespace-pre-wrap rounded-xl bg-muted p-2 text-muted-foreground">{detail.event.notes}</p>}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button size="sm" onClick={() => { setDlg({ open: true, event: detail.event }); setDetail(null); }}><Pencil className="size-4" />{detail.event.recurrence !== "none" ? "Modifier la série" : "Modifier"}</Button>
              {detail.event.recurrence !== "none" && (
                <Button size="sm" variant="outline" onClick={() => {
                  const e = detail.event;
                  const copy: CalendarEvent = { ...e, id: uid(), date: detail.date, recurrence: "none", recurrenceUntil: "", cancelledDates: [], status: "modified", replaces: { seriesId: e.id, date: detail.date } };
                  setDlg({ open: true, event: copy, single: { seriesId: e.id, date: detail.date } });
                  setDetail(null);
                }}><Pencil className="size-4" />Modifier cette date</Button>
              )}
              {detail.event.recurrence !== "none" && (
                <Button size="sm" variant="outline" onClick={async () => {
                  const e = detail.event;
                  const has = e.cancelledDates.includes(detail.date);
                  await db.events.put(touch({ ...e, cancelledDates: has ? e.cancelledDates.filter((x) => x !== detail.date) : [...e.cancelledDates, detail.date] }));
                  toast.success(has ? "Occurrence rétablie" : "Occurrence annulée");
                  setDetail(null);
                }}><Ban className="size-4" />{detail.event.cancelledDates.includes(detail.date) ? "Rétablir cette date" : "Annuler cette date"}</Button>
              )}
              <Button size="sm" variant="outline" onClick={async () => {
                if (!window.confirm(detail.event.recurrence !== "none" ? "Supprimer toute la série ?" : "Supprimer cet événement ?")) return;
                await db.events.delete(detail.event.id);
                toast.success("Événement supprimé");
                setDetail(null);
              }}><Trash2 className="size-4" />Supprimer</Button>
              <Button size="sm" variant="ghost" onClick={() => setDetail(null)}>Fermer</Button>
            </div>
          </div>
        </div>
      )}

      <EventDialog
        open={dlg.open}
        onOpenChange={(o) => setDlg((p) => ({ ...p, open: o }))}
        event={dlg.event}
        date={dlg.date ?? dateKey(new Date())}
        single={!!dlg.single}
        onSaved={async () => {
          const current = dlg.event ? await db.events.get(dlg.event.id) : undefined;
          if (current) {
            const linked = await db.exams.where("eventId").equals(current.id).first();
            if (linked) {
              await db.exams.put(touch({ ...linked, title: current.title, subjectId: current.subjectId, date: current.date }));
            }
          }
          const seriesChange = dlg.single;
          if (!seriesChange) return;
          const series = await db.events.get(seriesChange.seriesId);
          if (series && !series.cancelledDates.includes(seriesChange.date)) {
            await db.events.put(touch({ ...series, cancelledDates: [...series.cancelledDates, seriesChange.date] }));
          }
        }}
      />
      <ExamDialog
        open={examDlg.open}
        onOpenChange={(open) => setExamDlg((current) => ({ ...current, open }))}
        exam={examDlg.exam}
        subjects={subjectList}
        chapters={chapters}
      />
    </div>
  );
}
