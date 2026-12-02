import { useEffect, useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, Pill } from "./ui";
import { db } from "@/lib/db";
import { computeNext, RATINGS } from "@/lib/srs";
import { recordReview } from "@/lib/actions";
import { useSettings } from "@/lib/settings";
import { examMap, useEvents } from "@/hooks/use-data";
import { fmtDate, today } from "@/lib/dates";
import { cn } from "@/lib/utils";

export function ReviewDialog({ chapterId, onClose }: { chapterId: string | null; onClose: () => void }) {
  const chapter = useLiveQuery(() => (chapterId ? db.chapters.get(chapterId) : undefined), [chapterId]);
  const subject = useLiveQuery(() => (chapter ? db.subjects.get(chapter.subjectId) : undefined), [chapter?.subjectId]);
  const cards = useLiveQuery(() => (chapterId ? db.flashcards.where("chapterId").equals(chapterId).toArray() : []), [chapterId]) ?? [];
  const settings = useSettings();
  const events = useEvents();
  const [step, setStep] = useState<1 | 2>(1);
  const [recall, setRecall] = useState("");
  const [showContent, setShowContent] = useState(false);
  const [flipped, setFlipped] = useState<Record<string, boolean>>({});
  const [rating, setRating] = useState<number | null>(null);
  const [duration, setDuration] = useState(15);
  const [difficulties, setDifficulties] = useState("");
  const [notes, setNotes] = useState("");
  const [startedAt, setStartedAt] = useState(Date.now());
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (chapterId) {
      setStep(1); setRecall(""); setShowContent(false); setFlipped({}); setRating(null); setDifficulties(""); setNotes(""); setStartedAt(Date.now()); setDuration(15);
    }
  }, [chapterId]);

  const exam = chapter ? examMap(events, today()).get(chapter.subjectId) : undefined;
  const previews = useMemo(() => (chapter ? RATINGS.map((r) => computeNext(chapter, r.value, today(), settings.intervals, exam)) : []), [chapter, settings.intervals, exam]);

  const goEvaluate = () => {
    setDuration(Math.max(1, Math.round((Date.now() - startedAt) / 60000)));
    setStep(2);
  };
  const save = async () => {
    if (!chapter || rating === null) return;
    setSaving(true);
    try {
      const r = await recordReview(chapter.id, { rating, duration, difficulties, notes: [recall && `Restitution : ${recall}`, notes].filter(Boolean).join("\n\n") });
      toast.success(`Séance enregistrée. Prochaine révision : ${fmtDate(r.nextReview)} (dans ${r.intervalDays} j).`);
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erreur d'enregistrement");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={!!chapterId} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[94vh] overflow-y-auto sm:max-w-2xl">
        {chapter && (
          <>
            <DialogHeader>
              <div className="flex flex-wrap items-center gap-2">
                <Pill tone="primary">{subject?.name ?? "Matière"}</Pill>
                <Pill>Étape {step}/2</Pill>
                {exam && <Pill tone="warn">Examen le {fmtDate(exam)}</Pill>}
              </div>
              <DialogTitle className="font-display text-xl">Séance de révision · {chapter.title}</DialogTitle>
              <DialogDescription>
                {step === 1 ? "Rappel actif : restitue d'abord tout ce dont tu te souviens sans regarder ton cours, puis vérifie." : "Évalue honnêtement ta restitution : l'intervalle suivant s'adapte à ton résultat."}
              </DialogDescription>
            </DialogHeader>

            {step === 1 && (
              <div className="grid gap-4">
                {chapter.objectives && (
                  <div className="rounded-xl bg-muted p-3 text-sm">
                    <div className="mb-1 text-xs font-bold uppercase text-muted-foreground">Objectifs à restituer</div>
                    <p className="whitespace-pre-wrap">{chapter.objectives}</p>
                  </div>
                )}
                <Field label="Ce dont je me souviens (sans regarder)" htmlFor="recall">
                  <Textarea id="recall" rows={6} value={recall} onChange={(e) => setRecall(e.target.value)} placeholder="Plan, définitions, mécanismes, chiffres clés…" />
                </Field>
                {cards.length > 0 && (
                  <div className="grid gap-2">
                    <div className="text-xs font-bold uppercase text-muted-foreground">Flashcards du chapitre ({cards.length})</div>
                    {cards.map((c) => (
                      <button key={c.id} type="button" onClick={() => setFlipped((p) => ({ ...p, [c.id]: !p[c.id] }))} className="rounded-xl border border-border bg-card p-3 text-left text-sm shadow-soft">
                        <div className="font-semibold">{c.question}</div>
                        <div className={cn("mt-1 text-muted-foreground", !flipped[c.id] && "italic")}>{flipped[c.id] ? c.answer : "Touche pour voir la réponse"}</div>
                      </button>
                    ))}
                  </div>
                )}
                <Button type="button" variant="outline" onClick={() => setShowContent((v) => !v)}>
                  {showContent ? "Masquer le cours" : "Vérifier avec le contenu du chapitre"}
                </Button>
                {showContent && (
                  <div className="prose-cc max-h-80 overflow-y-auto rounded-xl border border-border p-3 text-sm" dangerouslySetInnerHTML={{ __html: chapter.content || "<p><em>Aucun contenu enregistré pour ce chapitre.</em></p>" }} />
                )}
                <Button type="button" onClick={goEvaluate}>Passer à l'évaluation</Button>
              </div>
            )}

            {step === 2 && (
              <div className="grid gap-4">
                <div className="grid gap-2" role="radiogroup" aria-label="Résultat de la séance">
                  {RATINGS.map((r, i) => (
                    <button
                      key={r.value}
                      type="button"
                      role="radio"
                      aria-checked={rating === r.value}
                      onClick={() => setRating(r.value)}
                      className={cn("grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-xl border p-3 text-left text-sm transition-colors", rating === r.value ? "border-primary bg-primary/10" : "border-border bg-card")}
                    >
                      <span className="min-w-0 font-semibold">{r.label}</span>
                      <span className="shrink-0 text-xs text-muted-foreground">→ {previews[i] ? `dans ${previews[i]!.intervalDays} j` : ""}</span>
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Durée (minutes)" htmlFor="r-duration"><Input id="r-duration" type="number" min={1} value={duration} onChange={(e) => setDuration(Math.max(0, Number(e.target.value) || 0))} /></Field>
                  <Field label="Prochaine date">
                    <div className="flex h-10 items-center rounded-md border border-border bg-muted px-3 text-sm font-semibold">{rating !== null && previews[rating] ? fmtDate(previews[rating]!.nextReview) : "—"}</div>
                  </Field>
                </div>
                <Field label="Difficultés rencontrées" htmlFor="r-diff"><Textarea id="r-diff" rows={2} value={difficulties} onChange={(e) => setDifficulties(e.target.value)} /></Field>
                <Field label="Notes" htmlFor="r-notes"><Textarea id="r-notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
                <div className="flex gap-2">
                  <Button type="button" variant="outline" onClick={() => setStep(1)}>Retour</Button>
                  <Button type="button" className="flex-1" disabled={rating === null || saving} onClick={save}>
                    {saving ? "Enregistrement…" : "Enregistrer la séance"}
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
