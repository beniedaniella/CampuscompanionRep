import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowLeft, CalendarClock, Check, Clock, FileDown, FileText, Paperclip, Pencil, Play, Plus, Trash2, BookCheck, Download, ExternalLink, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Section, EmptyState, Pill, Field, Dot } from "@/components/cc/ui";
import { RichEditor, SaveIndicator, type SaveState } from "@/components/cc/RichEditor";
import { AutoTextarea } from "@/components/cc/AutoTextarea";
import { ChapterDialog, DocumentDialog } from "@/components/cc/forms";
import { ReviewDialog } from "@/components/cc/ReviewDialog";
import { RescheduleDialog } from "@/components/cc/RescheduleDialog";
import { DocumentRow } from "@/components/cc/DocumentRow";
import { db, stamp, touch, statusLabel, DIFFICULTY_LABEL, PRIORITY_LABEL } from "@/lib/db";
import { addAttachment, deleteChapter, fmtSize, logStudy, markStudied, openBlob } from "@/lib/actions";
import { exportMarkdown, printLayout, renderPdf } from "@/lib/exporters";
import { fmtDate, fmtMinutes, today } from "@/lib/dates";
import { RATINGS } from "@/lib/srs";

export const Route = createFileRoute("/chapitre/$chapterId")({
  head: () => ({
    meta: [
      { title: "Chapitre — Campus Companion" },
      { name: "description", content: "Fiche pédagogique, contenu intégral et révisions du chapitre." },
      { property: "og:title", content: "Chapitre — Campus Companion" },
      { property: "og:description", content: "Fiche pédagogique, contenu intégral et révisions du chapitre." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ChapterPage,
});

function ChapterPage() {
  const { chapterId } = Route.useParams();
  const navigate = useNavigate();
  const chapter = useLiveQuery(() => db.chapters.get(chapterId), [chapterId]);
  const subject = useLiveQuery(() => (chapter ? db.subjects.get(chapter.subjectId) : undefined), [chapter?.subjectId]);
  const total = useLiveQuery(() => db.chapters.count(), []);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [edit, setEdit] = useState(false);
  const [review, setReview] = useState<string | null>(null);
  const [resched, setResched] = useState(false);
  const [studyMin, setStudyMin] = useState(30);

  if (!chapter)
    return total === undefined ? null : <EmptyState title="Chapitre introuvable" text="Il a peut-être été supprimé." action={<Button asChild><Link to="/cours">Retour aux cours</Link></Button>} />;

  const t = today();
  const meta = [`Matière : ${subject?.name ?? "—"}`, `Statut : ${statusLabel(chapter.status)} · Maîtrise ${chapter.mastery}/5`, `Prochaine révision : ${fmtDate(chapter.nextReview)}`, `Exporté le ${fmtDate(t)} depuis Campus Companion`];
  const fullHtml = () =>
    `${chapter.objectives ? `<h2>Objectifs d'apprentissage</h2><p>${chapter.objectives.replace(/</g, "&lt;").replace(/\n/g, "<br>")}</p>` : ""}${chapter.content}${chapter.notes ? `<h2>Notes personnelles</h2><p>${chapter.notes.replace(/</g, "&lt;").replace(/\n/g, "<br>")}</p>` : ""}`;

  return (
    <div className="grid grid-cols-1 gap-5">
      <Link to={subject ? "/cours/$subjectId" : "/cours"} params={{ subjectId: chapter.subjectId }} className="flex w-fit items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" />
        {subject?.name ?? "Mes cours"}
      </Link>

      <div className="rounded-3xl bg-hero p-5 shadow-soft">
        <div className="flex flex-wrap items-center gap-1.5">
          {subject && <Pill tone="primary"><Dot color={subject.color} />{subject.name}</Pill>}
          <Pill tone={chapter.status === "mastered" ? "good" : chapter.status === "review" ? "warn" : "muted"}>{statusLabel(chapter.status)}</Pill>
          <Pill>Maîtrise {chapter.mastery}/5</Pill>
          <Pill>Difficulté : {DIFFICULTY_LABEL[chapter.difficulty]?.toLowerCase()}</Pill>
          <Pill tone={chapter.priority === 3 ? "danger" : "muted"}>Priorité {PRIORITY_LABEL[chapter.priority]?.toLowerCase()}</Pill>
        </div>
        <h1 className="mt-2 text-2xl font-semibold sm:text-3xl">{chapter.title}</h1>
        {chapter.description && <p className="mt-1 text-sm text-muted-foreground">{chapter.description}</p>}
        <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
          <div className="rounded-xl bg-card/70 p-2.5"><div className="text-muted-foreground">Première étude</div><div className="font-bold">{fmtDate(chapter.firstStudiedAt)}</div></div>
          <div className="rounded-xl bg-card/70 p-2.5"><div className="text-muted-foreground">Dernière révision</div><div className="font-bold">{fmtDate(chapter.lastReviewAt)}</div></div>
          <div className="rounded-xl bg-card/70 p-2.5"><div className="text-muted-foreground">Prochaine révision</div><div className={chapter.nextReview && chapter.nextReview < t ? "font-bold text-destructive" : "font-bold"}>{fmtDate(chapter.nextReview)}</div></div>
          <div className="rounded-xl bg-card/70 p-2.5"><div className="text-muted-foreground">Temps consacré</div><div className="font-bold">{fmtMinutes(chapter.timeSpent)}</div></div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button onClick={() => setReview(chapter.id)}><Play className="size-4" />Lancer une révision</Button>
          {(chapter.status === "non" || chapter.status === "progress") && (
            <Button variant="secondary" onClick={async () => { await markStudied(chapter, 0); toast.success("Chapitre marqué comme étudié. Première révision programmée."); }}><BookCheck className="size-4" />Marquer comme étudié</Button>
          )}
          <Button variant="secondary" onClick={() => setResched(true)}><CalendarClock className="size-4" />Modifier la date</Button>
          <Button variant="secondary" onClick={() => setEdit(true)}><Pencil className="size-4" />Fiche</Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Button variant="secondary"><FileDown className="size-4" />Exporter</Button></DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onClick={() => renderPdf(chapter.title, meta, fullHtml())}>PDF</DropdownMenuItem>
              <DropdownMenuItem onClick={() => { try { printLayout(chapter.title, meta, fullHtml()); } catch (e) { toast.error(e instanceof Error ? e.message : "Impression impossible"); } }}>PDF mis en page (impression)</DropdownMenuItem>
              <DropdownMenuItem onClick={() => exportMarkdown(chapter.title, meta, fullHtml())}>Markdown</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Supprimer le chapitre"
            onClick={async () => {
              if (!window.confirm(`Supprimer « ${chapter.title} » et son contenu ? L'historique de révision est conservé.`)) return;
              const sid = chapter.subjectId;
              await deleteChapter(chapter.id);
              toast.success("Chapitre supprimé");
              void navigate({ to: "/cours/$subjectId", params: { subjectId: sid } });
            }}
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      </div>

      <Tabs defaultValue="contenu">
        <TabsList className="flex h-auto w-full justify-start overflow-x-auto">
          <TabsTrigger value="contenu">Contenu</TabsTrigger>
          <TabsTrigger value="fiche">Fiche</TabsTrigger>
          <TabsTrigger value="flashcards">Flashcards</TabsTrigger>
          <TabsTrigger value="sous">Sous-chapitres</TabsTrigger>
          <TabsTrigger value="fichiers">Fichiers</TabsTrigger>
          <TabsTrigger value="historique">Historique</TabsTrigger>
        </TabsList>

        <TabsContent value="contenu" className="mt-4 grid gap-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-muted-foreground">Contenu intégral, enregistré sur l'appareil, modifiable hors connexion.</p>
            <SaveIndicator state={saveState} />
          </div>
          <RichEditor
            key={chapter.id}
            initial={chapter.content}
            onStateChange={setSaveState}
            onSave={async (html, text) => {
              const cur = await db.chapters.get(chapter.id);
              if (!cur) throw new Error("Chapitre supprimé");
              await db.chapters.put(touch({ ...cur, content: html, contentText: text, status: cur.status === "non" && text.trim() ? "progress" : cur.status }));
            }}
          />
        </TabsContent>

        <TabsContent value="fiche" className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Section title="Objectifs d'apprentissage">
            <AutoTextarea id="objectives" value={chapter.objectives} onSave={async (v) => { const c = await db.chapters.get(chapter.id); if (c) await db.chapters.put(touch({ ...c, objectives: v })); }} placeholder="Un objectif par ligne" />
          </Section>
          <Section title="Notes personnelles">
            <AutoTextarea id="notes" value={chapter.notes} onSave={async (v) => { const c = await db.chapters.get(chapter.id); if (c) await db.chapters.put(touch({ ...c, notes: v })); }} placeholder="Ne saisis jamais de données identifiantes de patients." />
          </Section>
          <QuestionsBlock chapterId={chapter.id} />
          <Section title="Temps d'étude">
            <p className="mb-3 text-sm text-muted-foreground">Enregistre une séance d'étude (hors révision) pour suivre ton temps.</p>
            <div className="flex items-end gap-2">
              <Field label="Minutes" htmlFor="study-min"><Input id="study-min" type="number" min={1} value={studyMin} onChange={(e) => setStudyMin(Number(e.target.value) || 0)} className="w-28" /></Field>
              <Button onClick={async () => { if (studyMin > 0) { await logStudy(chapter, studyMin); toast.success(`${studyMin} min ajoutées`); } }}><Clock className="size-4" />Ajouter</Button>
            </div>
          </Section>
        </TabsContent>

        <TabsContent value="flashcards" className="mt-4"><FlashcardsBlock chapterId={chapter.id} /></TabsContent>
        <TabsContent value="sous" className="mt-4"><SubchaptersBlock chapterId={chapter.id} /></TabsContent>
        <TabsContent value="fichiers" className="mt-4"><FilesBlock chapterId={chapter.id} subjectId={chapter.subjectId} /></TabsContent>
        <TabsContent value="historique" className="mt-4"><HistoryBlock chapterId={chapter.id} /></TabsContent>
      </Tabs>

      <ChapterDialog open={edit} onOpenChange={setEdit} chapter={chapter} />
      <ReviewDialog chapterId={review} onClose={() => setReview(null)} />
      <RescheduleDialog chapter={resched ? chapter : null} onClose={() => setResched(false)} />
    </div>
  );
}

function QuestionsBlock({ chapterId }: { chapterId: string }) {
  const qs = useLiveQuery(() => db.questions.where("chapterId").equals(chapterId).toArray(), [chapterId]) ?? [];
  const [text, setText] = useState("");
  return (
    <Section title="Questions non comprises">
      <form className="mb-3 flex gap-2" onSubmit={async (e) => { e.preventDefault(); if (!text.trim()) return; await db.questions.add(stamp({ chapterId, text: text.trim(), resolved: false })); setText(""); }}>
        <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Ajouter une question…" aria-label="Nouvelle question" />
        <Button type="submit" size="icon" aria-label="Ajouter la question"><Plus className="size-4" /></Button>
      </form>
      {qs.length ? (
        <ul className="grid gap-1.5">
          {qs.map((q) => (
            <li key={q.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-lg bg-muted/60 px-2 py-1.5 text-sm">
              <button type="button" aria-label={q.resolved ? "Marquer non résolue" : "Marquer résolue"} onClick={() => db.questions.put(touch({ ...q, resolved: !q.resolved }))} className={q.resolved ? "grid size-6 place-items-center rounded-full bg-success text-primary-foreground" : "grid size-6 place-items-center rounded-full border-2 border-border"}>
                {q.resolved && <Check className="size-3.5" />}
              </button>
              <span className={q.resolved ? "text-muted-foreground line-through" : ""}>{q.text}</span>
              <button type="button" aria-label="Supprimer la question" onClick={() => db.questions.delete(q.id)} className="text-muted-foreground"><X className="size-4" /></button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">Aucune question en attente.</p>
      )}
    </Section>
  );
}

function FlashcardsBlock({ chapterId }: { chapterId: string }) {
  const cards = useLiveQuery(() => db.flashcards.where("chapterId").equals(chapterId).toArray(), [chapterId]) ?? [];
  const [q, setQ] = useState("");
  const [a, setA] = useState("");
  return (
    <Section title={`Flashcards (${cards.length})`}>
      <p className="mb-3 text-sm text-muted-foreground">Elles sont proposées pendant les séances de révision du chapitre (rappel actif).</p>
      <form className="mb-4 grid gap-2 sm:grid-cols-[1fr_1fr_auto]" onSubmit={async (e) => { e.preventDefault(); if (!q.trim() || !a.trim()) { toast.error("Question et réponse requises"); return; } await db.flashcards.add(stamp({ chapterId, question: q.trim(), answer: a.trim() })); setQ(""); setA(""); toast.success("Flashcard ajoutée"); }}>
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Question (recto)" aria-label="Question" />
        <Input value={a} onChange={(e) => setA(e.target.value)} placeholder="Réponse (verso)" aria-label="Réponse" />
        <Button type="submit"><Plus className="size-4" />Ajouter</Button>
      </form>
      {cards.length ? (
        <div className="grid gap-2 sm:grid-cols-2">
          {cards.map((c) => (
            <div key={c.id} className="rounded-xl border border-border p-3 text-sm">
              <div className="flex justify-between gap-2"><span className="font-semibold">{c.question}</span><button type="button" aria-label="Supprimer la flashcard" onClick={() => db.flashcards.delete(c.id)} className="text-muted-foreground"><X className="size-4" /></button></div>
              <div className="mt-1 text-muted-foreground">{c.answer}</div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState title="Aucune flashcard" text="Une carte = une idée, formulée comme une question précise." />
      )}
    </Section>
  );
}

function SubchaptersBlock({ chapterId }: { chapterId: string }) {
  const subs = useLiveQuery(() => db.subchapters.where("chapterId").equals(chapterId).sortBy("order"), [chapterId]) ?? [];
  const [title, setTitle] = useState("");
  return (
    <Section title="Sous-chapitres">
      <form className="mb-4 flex gap-2" onSubmit={async (e) => { e.preventDefault(); if (!title.trim()) return; await db.subchapters.add(stamp({ chapterId, title: title.trim(), content: "", order: Date.now() })); setTitle(""); }}>
        <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Titre du sous-chapitre" aria-label="Titre du sous-chapitre" />
        <Button type="submit"><Plus className="size-4" />Ajouter</Button>
      </form>
      {subs.length ? (
        <div className="grid gap-3">
          {subs.map((s) => (
            <div key={s.id} className="rounded-xl border border-border p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <Input defaultValue={s.title} aria-label="Titre" className="font-semibold" onBlur={(e) => e.target.value.trim() && db.subchapters.put(touch({ ...s, title: e.target.value.trim() }))} />
                <Button size="icon" variant="ghost" aria-label="Supprimer le sous-chapitre" onClick={() => window.confirm("Supprimer ce sous-chapitre ?") && db.subchapters.delete(s.id)}><Trash2 className="size-4" /></Button>
              </div>
              <AutoTextarea id={`sub-${s.id}`} value={s.content} rows={4} onSave={async (v) => { const cur = await db.subchapters.get(s.id); if (cur) await db.subchapters.put(touch({ ...cur, content: v })); }} placeholder="Contenu ou résumé du sous-chapitre" />
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Découpe le chapitre en sous-parties si besoin. Le contenu principal reste dans l'onglet Contenu.</p>
      )}
    </Section>
  );
}

function FilesBlock({ chapterId, subjectId }: { chapterId: string; subjectId: string }) {
  const atts = useLiveQuery(() => db.attachments.where("ownerId").equals(chapterId).toArray(), [chapterId]) ?? [];
  const docs = useLiveQuery(() => db.documents.where("chapterId").equals(chapterId).toArray(), [chapterId]) ?? [];
  const input = useRef<HTMLInputElement>(null);
  const [docOpen, setDocOpen] = useState(false);
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Section title="Pièces jointes" action={<Button size="sm" onClick={() => input.current?.click()}><Paperclip className="size-4" />Joindre</Button>}>
        <input ref={input} type="file" multiple hidden onChange={async (e) => { const files = Array.from(e.target.files ?? []); e.target.value = ""; for (const f of files) await addAttachment("chapter", chapterId, f); if (files.length) toast.success(`${files.length} fichier(s) joint(s)`); }} />
        <p className="mb-2 text-xs text-muted-foreground">Fichiers stockés sur l'appareil et inclus dans la sauvegarde ZIP complète.</p>
        {atts.length ? (
          <ul className="divide-y divide-border">
            {atts.map((a) => (
              <li key={a.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-2 text-sm">
                <div className="min-w-0"><div className="truncate font-semibold">{a.name}</div><div className="text-xs text-muted-foreground">{fmtSize(a.size)}</div></div>
                <div className="flex gap-1">
                  <Button size="icon" variant="ghost" aria-label={`Ouvrir ${a.name}`} onClick={() => openBlob(a.blob, a.name)}><ExternalLink className="size-4" /></Button>
                  <Button size="icon" variant="ghost" aria-label={`Télécharger ${a.name}`} onClick={() => openBlob(a.blob, a.name, true)}><Download className="size-4" /></Button>
                  <Button size="icon" variant="ghost" aria-label={`Supprimer ${a.name}`} onClick={() => window.confirm(`Supprimer ${a.name} ?`) && db.attachments.delete(a.id)}><Trash2 className="size-4" /></Button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState icon={<Paperclip />} title="Aucune pièce jointe" />
        )}
      </Section>
      <Section title="Documents de la bibliothèque" action={<Button size="sm" variant="outline" onClick={() => setDocOpen(true)}><FileText className="size-4" />Lier</Button>}>
        {docs.length ? <ul className="divide-y divide-border">{docs.map((d) => <DocumentRow key={d.id} doc={d} />)}</ul> : <p className="text-sm text-muted-foreground">Aucun document de la bibliothèque n'est associé à ce chapitre.</p>}
      </Section>
      <DocumentDialog open={docOpen} onOpenChange={setDocOpen} chapterId={chapterId} subjectId={subjectId} />
    </div>
  );
}

function HistoryBlock({ chapterId }: { chapterId: string }) {
  const hist = useLiveQuery(() => db.revisionHistory.where("chapterId").equals(chapterId).reverse().sortBy("createdAt"), [chapterId]) ?? [];
  const changes = useLiveQuery(() => db.revisionSchedules.where("chapterId").equals(chapterId).reverse().sortBy("createdAt"), [chapterId]) ?? [];
  const sessions = useLiveQuery(() => db.studySessions.where("chapterId").equals(chapterId).filter((s) => s.kind === "study").toArray(), [chapterId]) ?? [];
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Section title={`Séances de révision (${hist.length})`}>
        {hist.length ? (
          <ul className="divide-y divide-border">
            {hist.map((h) => (
              <li key={h.id} className="py-2.5 text-sm">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold">{fmtDate(h.date)}</span>
                  <Pill tone={h.rating >= 3 ? "good" : h.rating === 2 ? "warn" : "danger"}>{RATINGS[h.rating]?.label}</Pill>
                  <span className="text-xs text-muted-foreground">{h.duration} min · prochaine : {fmtDate(h.nextReview)} (+{h.intervalDays} j)</span>
                </div>
                {h.difficulties && <p className="mt-1 text-xs"><b>Difficultés :</b> {h.difficulties}</p>}
                {h.notes && <p className="mt-1 whitespace-pre-wrap text-xs text-muted-foreground">{h.notes}</p>}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">Aucune séance enregistrée.</p>
        )}
      </Section>
      <div className="grid gap-4">
        <Section title="Modifications manuelles de date">
          {changes.length ? (
            <ul className="grid gap-1 text-sm">
              {changes.map((c) => <li key={c.id}>{fmtDate(c.createdAt)} : {fmtDate(c.from)} → <b>{fmtDate(c.to)}</b> <span className="text-muted-foreground">({c.reason})</span></li>)}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Aucune.</p>
          )}
        </Section>
        <Section title="Séances d'étude">
          {sessions.length ? <ul className="grid gap-1 text-sm">{sessions.map((s) => <li key={s.id}>{fmtDate(s.date)} · {fmtMinutes(s.minutes)}</li>)}</ul> : <p className="text-sm text-muted-foreground">Aucune.</p>}
        </Section>
      </div>
    </div>
  );
}
