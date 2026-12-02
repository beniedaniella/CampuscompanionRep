import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, selectCls } from "./ui";
import { useSubjects } from "@/hooks/use-data";
import {
  db, touch, newSubject, newChapter, newEvent, newTask, newDocument, PALETTE, EVENT_TYPES, TASK_TYPES, DOC_TYPES, CHAPTER_STATUSES,
  type Subject, type Chapter, type CalendarEvent, type Task, type DocumentItem, type ChapterStatus, type Recurrence, type TaskStatus,
} from "@/lib/db";
import { today } from "@/lib/dates";
import { addAttachment } from "@/lib/actions";
import { cn } from "@/lib/utils";

function FormDialog({ open, onOpenChange, title, description, onSubmit, children, submitLabel = "Enregistrer" }: { open: boolean; onOpenChange: (o: boolean) => void; title: string; description?: string | undefined; onSubmit: () => Promise<void> | void; children: ReactNode; submitLabel?: string }) {
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await onSubmit();
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Enregistrement impossible");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
        <form onSubmit={submit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">{title}</DialogTitle>
            {description && <DialogDescription>{description}</DialogDescription>}
          </DialogHeader>
          {children}
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Annuler
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? "Enregistrement…" : submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ColorPicker({ value, onChange }: { value: string; onChange: (c: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Couleur">
      {PALETTE.map((c) => (
        <button key={c} type="button" role="radio" aria-checked={value === c} aria-label={`Couleur ${c}`} onClick={() => onChange(c)} className={cn("size-8 rounded-full border-2 transition-transform", value === c ? "scale-110 border-foreground" : "border-transparent")} style={{ backgroundColor: c }} />
      ))}
    </div>
  );
}

export function SubjectSelect({ value, onChange, allowEmpty = true, id }: { value: string; onChange: (v: string) => void; allowEmpty?: boolean; id?: string }) {
  const subjects = useSubjects();
  return (
    <select id={id} className={selectCls} value={value} onChange={(e) => onChange(e.target.value)}>
      {allowEmpty && <option value="">— Aucune matière —</option>}
      {subjects.map((s) => (
        <option key={s.id} value={s.id}>
          {s.name}
        </option>
      ))}
    </select>
  );
}

/* ---------- Subject ---------- */
export function SubjectDialog({ open, onOpenChange, subject }: { open: boolean; onOpenChange: (o: boolean) => void; subject?: Subject | undefined }) {
  const [f, setF] = useState<Subject>(subject ?? newSubject());
  const semesters = useLiveQuery(() => db.semesters.toArray(), []) ?? [];
  const years = useLiveQuery(() => db.academicYears.toArray(), []) ?? [];
  useEffect(() => {
    if (open) setF(subject ?? newSubject());
  }, [open, subject]);
  const set = <K extends keyof Subject>(k: K, v: Subject[K]) => setF((p) => ({ ...p, [k]: v }));
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={subject ? "Modifier la matière" : "Nouvelle matière"}
      onSubmit={async () => {
        if (!f.name.trim()) throw new Error("Le nom de la matière est obligatoire.");
        await db.subjects.put(touch({ ...f, name: f.name.trim() }));
        toast.success(subject ? "Matière modifiée" : "Matière créée");
      }}
    >
      <Field label="Nom *" htmlFor="s-name"><Input id="s-name" value={f.name} onChange={(e) => set("name", e.target.value)} placeholder="Ex. Physiologie cardiovasculaire" autoFocus /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Code (facultatif)" htmlFor="s-code"><Input id="s-code" value={f.code} onChange={(e) => set("code", e.target.value)} /></Field>
        <Field label="Volume horaire (h)" htmlFor="s-hours"><Input id="s-hours" type="number" min={0} value={f.hours ?? ""} onChange={(e) => set("hours", e.target.value ? Number(e.target.value) : null)} /></Field>
      </div>
      <Field label="Enseignant" htmlFor="s-teacher"><Input id="s-teacher" value={f.teacher} onChange={(e) => set("teacher", e.target.value)} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Semestre" htmlFor="s-sem">
          <select id="s-sem" className={selectCls} value={f.semesterId} onChange={(e) => set("semesterId", e.target.value)}>
            <option value="">— Non classé —</option>
            {semesters.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label} {years.find((y) => y.id === s.academicYearId)?.label ? `(${years.find((y) => y.id === s.academicYearId)?.label})` : ""}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Niveau" htmlFor="s-level"><Input id="s-level" value={f.level} onChange={(e) => set("level", e.target.value)} placeholder="Ex. L2, DFGSM2" /></Field>
      </div>
      <Field label="Description" htmlFor="s-desc"><Textarea id="s-desc" value={f.description} onChange={(e) => set("description", e.target.value)} rows={3} /></Field>
      <Field label="Couleur"><ColorPicker value={f.color} onChange={(c) => set("color", c)} /></Field>
      {semesters.length === 0 && <p className="text-xs text-muted-foreground">Astuce : crée tes années académiques et semestres dans Paramètres → Structure universitaire.</p>}
    </FormDialog>
  );
}

/* ---------- Chapter (metadata) ---------- */
export function ChapterDialog({ open, onOpenChange, chapter, subjectId, onCreated }: { open: boolean; onOpenChange: (o: boolean) => void; chapter?: Chapter | undefined; subjectId?: string; onCreated?: (id: string) => void }) {
  const subjects = useSubjects();
  const [f, setF] = useState<Chapter>(chapter ?? newChapter(subjectId ?? ""));
  useEffect(() => {
    if (open) setF(chapter ?? newChapter(subjectId ?? subjects[0]?.id ?? ""));
  }, [open, chapter, subjectId]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = <K extends keyof Chapter>(k: K, v: Chapter[K]) => setF((p) => ({ ...p, [k]: v }));
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={chapter ? "Modifier la fiche du chapitre" : "Nouveau chapitre"}
      description={chapter ? undefined : "Le contenu intégral se rédige ensuite dans l'éditeur du chapitre."}
      onSubmit={async () => {
        if (!f.title.trim()) throw new Error("Le titre est obligatoire.");
        if (!f.subjectId) throw new Error("Choisis une matière (crée-la d'abord si besoin).");
        await db.chapters.put(touch({ ...f, title: f.title.trim() }));
        toast.success(chapter ? "Chapitre modifié" : "Chapitre créé");
        if (!chapter) onCreated?.(f.id);
      }}
    >
      <Field label="Titre *" htmlFor="c-title"><Input id="c-title" value={f.title} onChange={(e) => set("title", e.target.value)} autoFocus /></Field>
      <Field label="Matière *" htmlFor="c-subject"><SubjectSelect id="c-subject" value={f.subjectId} onChange={(v) => set("subjectId", v)} allowEmpty={false} /></Field>
      <Field label="Description" htmlFor="c-desc"><Textarea id="c-desc" value={f.description} onChange={(e) => set("description", e.target.value)} rows={2} /></Field>
      <Field label="Objectifs d'apprentissage" htmlFor="c-obj"><Textarea id="c-obj" value={f.objectives} onChange={(e) => set("objectives", e.target.value)} rows={3} placeholder="Un objectif par ligne" /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Difficulté" htmlFor="c-diff">
          <select id="c-diff" className={selectCls} value={f.difficulty} onChange={(e) => set("difficulty", Number(e.target.value))}>
            <option value={1}>Faible</option><option value={2}>Modérée</option><option value={3}>Difficile</option><option value={4}>Très difficile</option>
          </select>
        </Field>
        <Field label="Priorité" htmlFor="c-prio">
          <select id="c-prio" className={selectCls} value={f.priority} onChange={(e) => set("priority", Number(e.target.value))}>
            <option value={1}>Basse</option><option value={2}>Moyenne</option><option value={3}>Haute</option>
          </select>
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Statut d'étude" htmlFor="c-status">
          <select id="c-status" className={selectCls} value={f.status} onChange={(e) => set("status", e.target.value as ChapterStatus)}>
            {CHAPTER_STATUSES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </Field>
        <Field label="Niveau de maîtrise (0-5)" htmlFor="c-mastery"><Input id="c-mastery" type="number" min={0} max={5} value={f.mastery} onChange={(e) => set("mastery", Math.max(0, Math.min(5, Number(e.target.value))))} /></Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Date de première étude" htmlFor="c-first"><Input id="c-first" type="date" value={f.firstStudiedAt} onChange={(e) => set("firstStudiedAt", e.target.value)} /></Field>
        <Field label="Prochaine révision" htmlFor="c-next"><Input id="c-next" type="date" value={f.nextReview} onChange={(e) => set("nextReview", e.target.value)} /></Field>
      </div>
    </FormDialog>
  );
}

/* ---------- Event ---------- */
const REMINDER_OPTIONS: [number, string][] = [[0, "À l'heure"], [10, "10 min avant"], [30, "30 min avant"], [60, "1 h avant"], [180, "3 h avant"], [1440, "La veille"]];
export function EventDialog({ open, onOpenChange, event, date, single, onSaved }: { open: boolean; onOpenChange: (o: boolean) => void; event?: CalendarEvent | undefined; date?: string; single?: boolean; onSaved?: () => Promise<void> | void }) {
  const [f, setF] = useState<CalendarEvent>(event ?? newEvent({ date: date ?? today() }));
  useEffect(() => {
    if (open) setF(event ?? newEvent({ date: date ?? today() }));
  }, [open, event, date]);
  const set = <K extends keyof CalendarEvent>(k: K, v: CalendarEvent[K]) => setF((p) => ({ ...p, [k]: v }));
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={single ? "Modifier cette date" : event ? "Modifier l'événement" : "Nouvel événement"}
      description={single ? "Seule cette occurrence change ; le reste de la série reste identique." : event && event.recurrence !== "none" ? "Les modifications s'appliquent à toute la série." : undefined}
      onSubmit={async () => {
        if (!f.title.trim()) throw new Error("Le titre est obligatoire.");
        if (!f.date) throw new Error("La date est obligatoire.");
        if (f.startTime && f.endTime && f.endTime < f.startTime) throw new Error("L'heure de fin doit suivre l'heure de début.");
        await db.events.put(touch({ ...f, title: f.title.trim(), status: event && f.status === "planned" && (event.date !== f.date || event.startTime !== f.startTime) ? "modified" : f.status }));
        await onSaved?.();
        toast.success(event ? "Événement modifié" : "Événement ajouté");
      }}
    >
      <Field label="Titre *" htmlFor="e-title"><Input id="e-title" value={f.title} onChange={(e) => set("title", e.target.value)} autoFocus /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Type" htmlFor="e-type">
          <select id="e-type" className={selectCls} value={f.type} onChange={(e) => set("type", e.target.value)}>{EVENT_TYPES.map((t) => <option key={t}>{t}</option>)}</select>
        </Field>
        <Field label="Date *" htmlFor="e-date"><Input id="e-date" type="date" value={f.date} onChange={(e) => set("date", e.target.value)} /></Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Début" htmlFor="e-start"><Input id="e-start" type="time" value={f.startTime} onChange={(e) => set("startTime", e.target.value)} /></Field>
        <Field label="Fin" htmlFor="e-end"><Input id="e-end" type="time" value={f.endTime} onChange={(e) => set("endTime", e.target.value)} /></Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Lieu" htmlFor="e-loc"><Input id="e-loc" value={f.location} onChange={(e) => set("location", e.target.value)} /></Field>
        <Field label="Enseignant / responsable" htmlFor="e-teacher"><Input id="e-teacher" value={f.teacher} onChange={(e) => set("teacher", e.target.value)} /></Field>
      </div>
      <Field label="Matière associée" htmlFor="e-subject"><SubjectSelect id="e-subject" value={f.subjectId} onChange={(v) => set("subjectId", v)} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Récurrence" htmlFor="e-rec">
          <select id="e-rec" className={selectCls} value={f.recurrence} onChange={(e) => set("recurrence", e.target.value as Recurrence)}>
            <option value="none">Aucune</option><option value="daily">Chaque jour</option><option value="weekly">Chaque semaine</option><option value="monthly">Chaque mois</option>
          </select>
        </Field>
        <Field label="Jusqu'au" htmlFor="e-until"><Input id="e-until" type="date" value={f.recurrenceUntil} disabled={f.recurrence === "none"} onChange={(e) => set("recurrenceUntil", e.target.value)} /></Field>
      </div>
      <Field label="Statut" htmlFor="e-status">
        <select id="e-status" className={selectCls} value={f.status} onChange={(e) => set("status", e.target.value as CalendarEvent["status"])}>
          <option value="planned">Prévu</option><option value="modified">Modifié</option><option value="cancelled">Annulé</option>
        </select>
      </Field>
      <Field label="Rappels" hint="Les rappels s'affichent quand l'application est ouverte ou installée et active (voir Paramètres → Notifications).">
        <div className="flex flex-wrap gap-2">
          {REMINDER_OPTIONS.map(([m, l]) => {
            const on = f.reminders.includes(m);
            return (
              <button key={m} type="button" onClick={() => set("reminders", on ? f.reminders.filter((x) => x !== m) : [...f.reminders, m])} className={cn("rounded-full border px-3 py-1 text-xs font-semibold", on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card")}>
                {l}
              </button>
            );
          })}
        </div>
      </Field>
      <Field label="Couleur"><ColorPicker value={f.color} onChange={(c) => set("color", c)} /></Field>
      <Field label="Description" htmlFor="e-desc"><Textarea id="e-desc" value={f.description} onChange={(e) => set("description", e.target.value)} rows={2} /></Field>
      <Field label="Notes" htmlFor="e-notes"><Textarea id="e-notes" value={f.notes} onChange={(e) => set("notes", e.target.value)} rows={2} /></Field>
    </FormDialog>
  );
}

/* ---------- Task ---------- */
export function TaskDialog({ open, onOpenChange, task }: { open: boolean; onOpenChange: (o: boolean) => void; task?: Task | undefined }) {
  const [f, setF] = useState<Task>(task ?? newTask());
  useEffect(() => {
    if (open) setF(task ?? newTask());
  }, [open, task]);
  const set = <K extends keyof Task>(k: K, v: Task[K]) => setF((p) => ({ ...p, [k]: v }));
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={task ? "Modifier le travail" : "Nouveau travail"}
      onSubmit={async () => {
        if (!f.title.trim()) throw new Error("Le titre est obligatoire.");
        await db.tasks.put(touch({ ...f, title: f.title.trim() }));
        toast.success(task ? "Travail modifié" : "Travail créé");
      }}
    >
      <Field label="Titre *" htmlFor="t-title"><Input id="t-title" value={f.title} onChange={(e) => set("title", e.target.value)} autoFocus /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Type" htmlFor="t-type"><select id="t-type" className={selectCls} value={f.type} onChange={(e) => set("type", e.target.value)}>{TASK_TYPES.map((t) => <option key={t}>{t}</option>)}</select></Field>
        <Field label="Date limite" htmlFor="t-due"><Input id="t-due" type="date" value={f.dueDate} onChange={(e) => set("dueDate", e.target.value)} /></Field>
      </div>
      <Field label="Matière" htmlFor="t-subject"><SubjectSelect id="t-subject" value={f.subjectId} onChange={(v) => set("subjectId", v)} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Priorité" htmlFor="t-prio"><select id="t-prio" className={selectCls} value={f.priority} onChange={(e) => set("priority", Number(e.target.value))}><option value={1}>Basse</option><option value={2}>Moyenne</option><option value={3}>Haute</option></select></Field>
        <Field label="Statut" htmlFor="t-status"><select id="t-status" className={selectCls} value={f.status} onChange={(e) => set("status", e.target.value as TaskStatus)}><option value="todo">À faire</option><option value="progress">En cours</option><option value="done">Terminé</option></select></Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Temps estimé (min)" htmlFor="t-est"><Input id="t-est" type="number" min={0} value={f.estimatedMinutes} onChange={(e) => set("estimatedMinutes", Number(e.target.value) || 0)} /></Field>
        <Field label="Temps réel (min)" htmlFor="t-act"><Input id="t-act" type="number" min={0} value={f.actualMinutes} onChange={(e) => set("actualMinutes", Number(e.target.value) || 0)} /></Field>
      </div>
      <Field label="Membres du groupe" htmlFor="t-members" hint="Séparés par des virgules"><Input id="t-members" value={f.members} onChange={(e) => set("members", e.target.value)} /></Field>
      <Field label="Description" htmlFor="t-desc"><Textarea id="t-desc" value={f.description} onChange={(e) => set("description", e.target.value)} rows={3} /></Field>
      <Field label="Notes" htmlFor="t-notes"><Textarea id="t-notes" value={f.notes} onChange={(e) => set("notes", e.target.value)} rows={2} /></Field>
    </FormDialog>
  );
}

/* ---------- Document ---------- */
export function DocumentDialog({ open, onOpenChange, doc, chapterId, subjectId }: { open: boolean; onOpenChange: (o: boolean) => void; doc?: DocumentItem | undefined; chapterId?: string; subjectId?: string }) {
  const [f, setF] = useState<DocumentItem>(doc ?? newDocument({ chapterId: chapterId ?? "", subjectId: subjectId ?? "" }));
  const [mode, setMode] = useState<"file" | "link" | "meta">("file");
  const [file, setFile] = useState<File | null>(null);
  const chapters = useLiveQuery(() => (f.subjectId ? db.chapters.where("subjectId").equals(f.subjectId).toArray() : db.chapters.toArray()), [f.subjectId]) ?? [];
  useEffect(() => {
    if (open) {
      setF(doc ?? newDocument({ chapterId: chapterId ?? "", subjectId: subjectId ?? "" }));
      setMode(doc ? (doc.attachmentId ? "file" : doc.url ? "link" : "meta") : "file");
      setFile(null);
    }
  }, [open, doc, chapterId, subjectId]);
  const set = <K extends keyof DocumentItem>(k: K, v: DocumentItem[K]) => setF((p) => ({ ...p, [k]: v }));
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={doc ? "Modifier la ressource" : "Ajouter une ressource"}
      onSubmit={async () => {
        let next = { ...f };
        if (mode === "file" && file) {
          if (next.attachmentId) await db.attachments.delete(next.attachmentId);
          const a = await addAttachment("document", next.id, file);
          next = { ...next, attachmentId: a.id, title: next.title.trim() || file.name };
        }
        if (mode === "file" && !next.attachmentId) throw new Error("Choisis un fichier à enregistrer sur l'appareil.");
        if (mode === "link") {
          if (!/^https?:\/\//i.test(next.url)) throw new Error("Le lien doit commencer par http:// ou https://");
        }
        if (mode !== "file" && next.attachmentId) {
          await db.attachments.delete(next.attachmentId);
          next.attachmentId = "";
        }
        if (mode !== "link") next.url = mode === "file" ? next.url : "";
        if (!next.title.trim()) throw new Error("Le titre est obligatoire.");
        await db.documents.put(touch(next));
        toast.success(mode === "file" ? "Fichier enregistré sur l'appareil" : "Ressource enregistrée");
      }}
    >
      <div className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1 text-xs font-semibold">
        {([["file", "Fichier sur l'appareil"], ["link", "Lien externe"], ["meta", "Référence / note"]] as const).map(([m, l]) => (
          <button key={m} type="button" onClick={() => setMode(m)} className={cn("rounded-lg px-2 py-2", mode === m ? "bg-card text-foreground shadow-soft" : "text-muted-foreground")}>
            {l}
          </button>
        ))}
      </div>
      {mode === "file" && (
        <Field label="Fichier" htmlFor="d-file" hint={doc?.attachmentId && !file ? "Un fichier est déjà enregistré. Choisis-en un autre pour le remplacer." : "PDF, DOCX, XLSX, PPTX, images… Le fichier est copié dans le stockage local de l'appareil."}>
          <Input id="d-file" type="file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </Field>
      )}
      {mode === "link" && <Field label="Adresse (URL)" htmlFor="d-url"><Input id="d-url" type="url" value={f.url} onChange={(e) => set("url", e.target.value)} placeholder="https://" /></Field>}
      <Field label="Titre" htmlFor="d-title"><Input id="d-title" value={f.title} onChange={(e) => set("title", e.target.value)} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Type" htmlFor="d-type"><select id="d-type" className={selectCls} value={f.type} onChange={(e) => set("type", e.target.value)}>{DOC_TYPES.map((t) => <option key={t}>{t}</option>)}</select></Field>
        <Field label="Auteur" htmlFor="d-author"><Input id="d-author" value={f.author} onChange={(e) => set("author", e.target.value)} /></Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Matière" htmlFor="d-subject"><SubjectSelect id="d-subject" value={f.subjectId} onChange={(v) => setF((p) => ({ ...p, subjectId: v, chapterId: "" }))} /></Field>
        <Field label="Chapitre associé" htmlFor="d-chapter">
          <select id="d-chapter" className={selectCls} value={f.chapterId} onChange={(e) => set("chapterId", e.target.value)}>
            <option value="">— Aucun —</option>
            {chapters.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Année" htmlFor="d-year"><Input id="d-year" value={f.year} onChange={(e) => set("year", e.target.value)} /></Field>
        <Field label="Source" htmlFor="d-source"><Input id="d-source" value={f.source} onChange={(e) => set("source", e.target.value)} placeholder="Éditeur, revue, site…" /></Field>
      </div>
      <Field label="Mots-clés" htmlFor="d-kw" hint="Séparés par des virgules"><Input id="d-kw" value={f.keywords} onChange={(e) => set("keywords", e.target.value)} /></Field>
      <Field label="Description" htmlFor="d-desc"><Textarea id="d-desc" value={f.description} onChange={(e) => set("description", e.target.value)} rows={2} /></Field>
    </FormDialog>
  );
}
