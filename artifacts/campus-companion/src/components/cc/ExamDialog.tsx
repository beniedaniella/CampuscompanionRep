import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, selectCls } from "@/components/cc/ui";
import { db, newEvent, stamp, touch, type Chapter, type Exam, type Subject } from "@/lib/db";
import { today } from "@/lib/dates";

type ExamForm = Pick<Exam, "title" | "subjectId" | "date" | "chapterIds" | "coefficient" | "notes">;

function emptyExam(subjectId = ""): ExamForm {
  return { title: "", subjectId, date: today(), chapterIds: [], coefficient: 1, notes: "" };
}

export function ExamDialog({
  open,
  onOpenChange,
  exam,
  subjects,
  chapters,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  exam?: Exam;
  subjects: Subject[];
  chapters: Chapter[];
}) {
  const [form, setForm] = useState<ExamForm>(emptyExam());
  const availableChapters = chapters.filter((chapter) => chapter.subjectId === form.subjectId);

  useEffect(() => {
    if (!open) return;
    setForm(
      exam
        ? {
            title: exam.title || "",
            subjectId: exam.subjectId,
            date: exam.date,
            chapterIds: exam.chapterIds ?? [],
            coefficient: exam.coefficient || 1,
            notes: exam.notes || "",
          }
        : emptyExam(subjects[0]?.id ?? ""),
    );
  }, [open, exam, subjects]);

  const set = <K extends keyof ExamForm>(key: K, value: ExamForm[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const save = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const title = form.title.trim();
    if (!title) { toast.error("Donne un intitulé à l’examen."); return; }
    if (!form.subjectId) { toast.error("Choisis une matière."); return; }
    if (!form.date) { toast.error("Choisis une date."); return; }
    if (!Number.isFinite(form.coefficient) || form.coefficient <= 0) {
      toast.error("Le coefficient doit être supérieur à zéro.");
      return;
    }

    const subject = subjects.find((item) => item.id === form.subjectId);
    try {
      await db.transaction("rw", db.events, db.exams, async () => {
        const existingEvent = exam?.eventId ? await db.events.get(exam.eventId) : undefined;
        const eventRow = existingEvent
          ? touch({
              ...existingEvent,
              title,
              date: form.date,
              subjectId: form.subjectId,
              type: "Examen",
              color: subject?.color ?? existingEvent.color,
              description: form.notes,
            })
          : newEvent({
              title,
              date: form.date,
              subjectId: form.subjectId,
              type: "Examen",
              color: subject?.color ?? "#829BD0",
              description: form.notes,
            });

        await db.events.put(eventRow);
        const examRow = exam
          ? touch({ ...exam, ...form, title, eventId: eventRow.id })
          : stamp({ ...form, title, eventId: eventRow.id });
        await db.exams.put(examRow);
      });
      toast.success(exam ? "Examen modifié et mis à jour dans l’agenda" : "Examen ajouté à l’agenda");
      onOpenChange(false);
    } catch (error) {
      toast.error(`L’examen n’a pas pu être enregistré : ${error instanceof Error ? error.message : "erreur inconnue"}`);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{exam ? "Modifier l’examen" : "Nouvel examen"}</DialogTitle>
        </DialogHeader>
        <form className="grid gap-4" onSubmit={(event) => void save(event)}>
          <Field label="Intitulé *" htmlFor="exam-title">
            <Input
              id="exam-title"
              value={form.title}
              onChange={(event) => set("title", event.target.value)}
              placeholder="Ex. Examen de physiologie"
              autoFocus
            />
          </Field>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Matière *" htmlFor="exam-subject">
              <select
                id="exam-subject"
                className={selectCls}
                value={form.subjectId}
                onChange={(event) => setForm((current) => ({
                  ...current,
                  subjectId: event.target.value,
                  chapterIds: [],
                }))}
              >
                <option value="">Choisir une matière</option>
                {subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}
              </select>
            </Field>
            <Field label="Date *" htmlFor="exam-date">
              <Input id="exam-date" type="date" value={form.date} onChange={(event) => set("date", event.target.value)} />
            </Field>
            <Field label="Coefficient" htmlFor="exam-coefficient">
              <Input
                id="exam-coefficient"
                type="number"
                min="0.01"
                step="0.1"
                value={form.coefficient}
                onChange={(event) => set("coefficient", Number(event.target.value))}
              />
            </Field>
          </div>
          <Field label="Chapitres couverts" hint="Sélectionne les chapitres qui seront révisés en priorité avant cette échéance.">
            {availableChapters.length ? (
              <div className="grid max-h-48 gap-1 overflow-y-auto rounded-xl border border-border p-2">
                {availableChapters.map((chapter) => (
                  <label key={chapter.id} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 text-base hover:bg-muted">
                    <input
                      type="checkbox"
                      checked={form.chapterIds.includes(chapter.id)}
                      onChange={(event) => set(
                        "chapterIds",
                        event.target.checked
                          ? [...form.chapterIds, chapter.id]
                          : form.chapterIds.filter((id) => id !== chapter.id),
                      )}
                      className="size-4 accent-primary"
                    />
                    <span className="truncate">{chapter.title || "Chapitre sans titre"}</span>
                  </label>
                ))}
              </div>
            ) : (
              <p className="rounded-xl bg-muted p-3 text-base text-muted-foreground">
                Crée d’abord des chapitres dans cette matière pour les associer à l’examen.
              </p>
            )}
          </Field>
          <Field label="Notes" htmlFor="exam-notes">
            <Textarea id="exam-notes" value={form.notes} onChange={(event) => set("notes", event.target.value)} rows={3} />
          </Field>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Annuler</Button>
            <Button type="submit">{exam ? "Enregistrer" : "Ajouter à l’agenda"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
