import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowLeft, FilePlus2, Pencil, Play, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { PageHeader, Section, EmptyState, Pill, ProgressBar, Stat } from "@/components/cc/ui";
import { SubjectDialog, ChapterDialog, DocumentDialog } from "@/components/cc/forms";
import { ReviewDialog } from "@/components/cc/ReviewDialog";
import { DocumentRow } from "@/components/cc/DocumentRow";
import { db, statusLabel, CHAPTER_STATUSES, DIFFICULTY_LABEL } from "@/lib/db";
import { deleteSubject } from "@/lib/actions";
import { fmtDate, fmtMinutes, today } from "@/lib/dates";

export const Route = createFileRoute("/cours/$subjectId")({
  head: () => ({
    meta: [
      { title: "Matière — Campus Companion" },
      { name: "description", content: "Chapitres, documents et progression de la matière." },
      { property: "og:title", content: "Matière — Campus Companion" },
      { property: "og:description", content: "Chapitres, documents et progression de la matière." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SubjectPage,
});

function SubjectPage() {
  const { subjectId } = Route.useParams();
  const navigate = useNavigate();
  const subject = useLiveQuery(() => db.subjects.get(subjectId), [subjectId]);
  const chapters = useLiveQuery(() => db.chapters.where("subjectId").equals(subjectId).sortBy("order"), [subjectId]) ?? [];
  const docs = useLiveQuery(() => db.documents.where("subjectId").equals(subjectId).toArray(), [subjectId]) ?? [];
  const [edit, setEdit] = useState(false);
  const [newCh, setNewCh] = useState(false);
  const [newDoc, setNewDoc] = useState(false);
  const [review, setReview] = useState<string | null>(null);
  const loaded = useLiveQuery(() => db.subjects.count(), []);

  if (subject === undefined)
    return loaded === undefined ? null : (
      <EmptyState title="Matière introuvable" text="Elle a peut-être été supprimée." action={<Button asChild><Link to="/cours">Retour aux cours</Link></Button>} />
    );

  const t = today();
  const ok = chapters.filter((c) => c.status === "understood" || c.status === "mastered").length;
  const pct = chapters.length ? Math.round((ok / chapters.length) * 100) : 0;
  const time = chapters.reduce((a, c) => a + c.timeSpent, 0);

  return (
    <div className="grid grid-cols-1 gap-5">
      <Link to="/cours" className="flex w-fit items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" />Mes cours</Link>
      <PageHeader
        title={subject.name}
        subtitle={[subject.code, subject.teacher && `Enseignant : ${subject.teacher}`, subject.level, subject.hours ? `${subject.hours} h` : ""].filter(Boolean).join(" · ") || undefined}
        icon={<span className="size-4 shrink-0 rounded-full" style={{ backgroundColor: subject.color }} />}
        actions={
          <>
            <Button variant="outline" size="icon" aria-label="Modifier la matière" onClick={() => setEdit(true)}><Pencil className="size-4" /></Button>
            <AlertDialog>
              <AlertDialogTrigger asChild><Button variant="outline" size="icon" aria-label="Supprimer la matière"><Trash2 className="size-4" /></Button></AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Supprimer « {subject.name} » ?</AlertDialogTitle>
                  <AlertDialogDescription>Ses {chapters.length} chapitre(s), leur contenu, flashcards et pièces jointes seront supprimés. L'historique des révisions est conservé. Pense à faire une sauvegarde avant.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Annuler</AlertDialogCancel>
                  <AlertDialogAction onClick={async () => { await deleteSubject(subject.id); toast.success("Matière supprimée"); void navigate({ to: "/cours" }); }}>Supprimer</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </>
        }
      />
      {subject.description && <p className="-mt-3 text-sm text-muted-foreground">{subject.description}</p>}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Chapitres" value={chapters.length} />
        <Stat label="Compris / maîtrisés" value={`${pct}%`} />
        <Stat label="À réviser" value={chapters.filter((c) => c.nextReview && c.nextReview <= t).length} tone="warn" />
        <Stat label="Temps d'étude" value={fmtMinutes(time)} />
      </div>
      <ProgressBar value={pct} />

      <Section title="Chapitres" action={<Button size="sm" onClick={() => setNewCh(true)}><Plus className="size-4" />Chapitre</Button>}>
        {chapters.length ? (
          <ul className="divide-y divide-border">
            {chapters.map((c) => (
              <li key={c.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3">
                <div className="min-w-0">
                  <Link to="/chapitre/$chapterId" params={{ chapterId: c.id }} className="block truncate font-semibold hover:underline">{c.title}</Link>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    <Pill tone={c.status === "mastered" ? "good" : c.status === "review" ? "warn" : c.status === "non" ? "muted" : "primary"}>{statusLabel(c.status)}</Pill>
                    <Pill>Maîtrise {c.mastery}/5</Pill>
                    <Pill>{DIFFICULTY_LABEL[c.difficulty]}</Pill>
                    {c.nextReview && <Pill tone={c.nextReview < t ? "danger" : c.nextReview === t ? "highlight" : "muted"}>Révision {fmtDate(c.nextReview, { day: "numeric", month: "short" })}</Pill>}
                  </div>
                </div>
                <Button size="sm" variant="outline" onClick={() => setReview(c.id)} aria-label={`Réviser ${c.title}`}><Play className="size-3.5" /></Button>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="Aucun chapitre" text="Ajoute ton premier chapitre pour y enregistrer son contenu." action={<Button onClick={() => setNewCh(true)}>Ajouter un chapitre</Button>} />
        )}
        <div className="mt-3 flex flex-wrap gap-1.5 text-xs text-muted-foreground">
          {CHAPTER_STATUSES.map(([s, l], i) => <span key={s}>{i > 0 ? "· " : ""}{l} : {chapters.filter((c) => c.status === s).length}</span>)}
        </div>
      </Section>

      <Section title="Documents associés" action={<Button size="sm" variant="outline" onClick={() => setNewDoc(true)}><FilePlus2 className="size-4" />Ajouter</Button>}>
        {docs.length ? <ul className="divide-y divide-border">{docs.map((d) => <DocumentRow key={d.id} doc={d} />)}</ul> : <p className="text-sm text-muted-foreground">Aucun document lié à cette matière.</p>}
      </Section>

      <SubjectDialog open={edit} onOpenChange={setEdit} subject={subject} />
      <ChapterDialog open={newCh} onOpenChange={setNewCh} subjectId={subject.id} onCreated={(id) => void navigate({ to: "/chapitre/$chapterId", params: { chapterId: id } })} />
      <DocumentDialog open={newDoc} onOpenChange={setNewDoc} subjectId={subject.id} />
      <ReviewDialog chapterId={review} onClose={() => setReview(null)} />
    </div>
  );
}
