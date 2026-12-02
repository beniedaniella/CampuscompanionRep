import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PageHeader, Section, EmptyState, Stat, Field, selectCls } from "@/components/cc/ui";
import { useSubjects } from "@/hooks/use-data";
import { db, stamp, touch, type Grade } from "@/lib/db";
import { averagesBySubject, toTwenty, weightedAverage } from "@/lib/grades";
import { fmtDate, today } from "@/lib/dates";

export const Route = createFileRoute("/notes")({
  head: () => ({
    meta: [
      { title: "Notes d'examen — Campus Companion" },
      { name: "description", content: "Saisis tes notes d'examen et suis tes moyennes pondérées par matière." },
      { property: "og:title", content: "Notes d'examen — Campus Companion" },
      { property: "og:description", content: "Saisis tes notes d'examen et suis tes moyennes pondérées par matière." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Notes,
});

const fmt = (n: number | null | undefined) => (n === null || n === undefined ? "—" : n.toFixed(2).replace(".", ","));
const blank = (subjectId = ""): Grade => stamp({ subjectId, label: "", date: today(), score: NaN, outOf: 20, coefficient: 1, notes: "" });

function Notes() {
  const subjects = useSubjects();
  const grades = useLiveQuery(() => db.grades.orderBy("date").reverse().toArray(), []) ?? [];
  const exams = useLiveQuery(() => db.exams.orderBy("date").reverse().toArray(), []) ?? [];
  const [edit, setEdit] = useState<Grade | null>(null);
  const [isNew, setIsNew] = useState(false);
  const avg = averagesBySubject(grades);
  const overall = weightedAverage(grades);

  const save = async (): Promise<void> => {
    if (!edit) return;
    const err = !edit.subjectId ? "Choisis une matière."
      : !edit.label.trim() ? "Donne un intitulé à l'épreuve."
      : toTwenty(edit) === null ? "Note invalide : elle doit être positive et le barème supérieur à 0."
      : edit.score > edit.outOf ? "La note dépasse le barème."
      : !(edit.coefficient > 0) ? "Le coefficient doit être supérieur à 0." : "";
    if (err) { toast.error(err); return; }
    await db.grades.put(touch({ ...edit, label: edit.label.trim() }));
    toast.success(isNew ? "Note ajoutée" : "Note modifiée");
    setEdit(null);
  };
  const num = (v: string) => (v === "" ? NaN : Number(v.replace(",", ".")));

  return (
    <div className="grid grid-cols-1 gap-5">
      <PageHeader title="Notes d'examen" subtitle="Tes résultats et moyennes pondérées, calculés sur 20." actions={<Button disabled={!subjects.length} onClick={() => { setIsNew(true); setEdit(blank(subjects[0]?.id)); }}><Plus className="size-4" />Note</Button>} />
      {!subjects.length && <EmptyState title="Ajoute d'abord une matière" text="Les notes sont rattachées à une matière (Mes cours)." />}
      {subjects.length > 0 && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label="Moyenne générale" value={fmt(overall)} />
          <Stat label="Notes saisies" value={grades.length} />
        </div>
      )}
      {subjects.length > 0 && (
        <Section title="Moyennes par matière">
          <div className="grid gap-2">
            {subjects.map((s) => {
              const list = grades.filter((g) => g.subjectId === s.id);
              return (
                <div key={s.id} className="rounded-2xl border border-border bg-card p-3" style={{ borderLeft: `4px solid ${s.color}` }}>
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-2">
                    <span className="truncate font-semibold">{s.name}</span>
                    <span className="font-display text-lg font-semibold" aria-label={`Moyenne ${s.name}`}>{fmt(avg.get(s.id))}<span className="text-xs text-muted-foreground">/20</span></span>
                  </div>
                  {list.length ? (
                    <ul className="mt-2 grid gap-1.5">
                      {list.map((g) => (
                        <li key={g.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 text-sm">
                          <div className="min-w-0">
                            <div className="truncate font-medium">{g.label}</div>
                            <div className="text-xs text-muted-foreground">
                              {fmtDate(g.date)} · coef. {String(g.coefficient).replace(".", ",")}{g.outOf !== 20 && ` · ${fmt(toTwenty(g))}/20`}
                              {g.examId && ` · ${exams.find((exam) => exam.id === g.examId)?.title ?? "Examen associé"}`}
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-1">
                            <span className="font-semibold">{String(g.score).replace(".", ",")}/{g.outOf}</span>
                            <Button size="icon" variant="ghost" aria-label={`Modifier ${g.label}`} onClick={() => { setIsNew(false); setEdit(g); }}><Pencil className="size-4" /></Button>
                            <Button size="icon" variant="ghost" aria-label={`Supprimer ${g.label}`} onClick={async () => { if (!window.confirm("Supprimer cette note ?")) return; await db.grades.delete(g.id); toast.success("Note supprimée"); }}><Trash2 className="size-4" /></Button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : <p className="mt-1 text-xs text-muted-foreground">Aucune note.</p>}
                </div>
              );
            })}
          </div>
        </Section>
      )}

      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{isNew ? "Nouvelle note" : "Modifier la note"}</DialogTitle></DialogHeader>
          {edit && (
            <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); void save(); }}>
              <Field label="Matière *" htmlFor="g-subject">
                <select id="g-subject" className={selectCls} value={edit.subjectId} onChange={(e) => setEdit({ ...edit, subjectId: e.target.value, examId: exams.find((exam) => exam.id === edit.examId)?.subjectId === e.target.value ? edit.examId : undefined })}>
                  {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </Field>
              <Field label="Examen associé" htmlFor="g-exam">
                <select
                  id="g-exam"
                  className={selectCls}
                  value={edit.examId ?? ""}
                  onChange={(e) => {
                    const exam = exams.find((item) => item.id === e.target.value);
                    setEdit({ ...edit, examId: exam?.id, coefficient: exam?.coefficient ?? edit.coefficient });
                  }}
                >
                  <option value="">Aucun examen associé</option>
                  {exams.filter((exam) => exam.subjectId === edit.subjectId).map((exam) => (
                    <option key={exam.id} value={exam.id}>{exam.title} · {fmtDate(exam.date)}</option>
                  ))}
                </select>
              </Field>
              <Field label="Épreuve *" htmlFor="g-label"><Input id="g-label" value={edit.label} placeholder="Partiel, contrôle continu…" onChange={(e) => setEdit({ ...edit, label: e.target.value })} /></Field>
              <div className="grid grid-cols-3 gap-3">
                <Field label="Note *" htmlFor="g-score"><Input id="g-score" inputMode="decimal" value={Number.isNaN(edit.score) ? "" : String(edit.score)} onChange={(e) => setEdit({ ...edit, score: num(e.target.value) })} /></Field>
                <Field label="Sur" htmlFor="g-out"><Input id="g-out" inputMode="decimal" value={Number.isNaN(edit.outOf) ? "" : String(edit.outOf)} onChange={(e) => setEdit({ ...edit, outOf: num(e.target.value) })} /></Field>
                <Field label="Coefficient" htmlFor="g-coef"><Input id="g-coef" inputMode="decimal" value={Number.isNaN(edit.coefficient) ? "" : String(edit.coefficient)} onChange={(e) => setEdit({ ...edit, coefficient: num(e.target.value) })} /></Field>
              </div>
              <Field label="Date" htmlFor="g-date"><Input id="g-date" type="date" value={edit.date} onChange={(e) => setEdit({ ...edit, date: e.target.value })} /></Field>
              <Field label="Notes personnelles" htmlFor="g-notes"><Textarea id="g-notes" value={edit.notes} onChange={(e) => setEdit({ ...edit, notes: e.target.value })} rows={2} /></Field>
              <DialogFooter><Button type="button" variant="ghost" onClick={() => setEdit(null)}>Annuler</Button><Button type="submit">Enregistrer</Button></DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
