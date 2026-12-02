import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Library, Plus, Search, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader, Section, EmptyState, selectCls } from "@/components/cc/ui";
import { DocumentDialog } from "@/components/cc/forms";
import { DocumentRow } from "@/components/cc/DocumentRow";
import { useChapters, useSubjects } from "@/hooks/use-data";
import { db, DOC_TYPES, type DocumentItem } from "@/lib/db";

export const Route = createFileRoute("/bibliotheque")({
  validateSearch: (search: Record<string, unknown>) => ({
    q: typeof search.q === "string" ? search.q : "",
  }),
  head: () => ({
    meta: [
      { title: "Bibliothèque — Campus Companion" },
      { name: "description", content: "PDF, livres, articles, notes, liens et références, classés par matière et chapitre." },
      { property: "og:title", content: "Bibliothèque — Campus Companion" },
      { property: "og:description", content: "PDF, livres, articles, notes, liens et références, classés par matière et chapitre." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Bibliotheque,
});

function Bibliotheque() {
  const search = Route.useSearch();
  const docs = useLiveQuery(() => db.documents.toArray(), [], [] as DocumentItem[]) ?? [];
  const subjects = useSubjects();
  const chapters = useChapters();
  const [q, setQ] = useState(search.q);
  const [type, setType] = useState("");
  const [subject, setSubject] = useState("");
  const [storage, setStorage] = useState("");
  const [fav, setFav] = useState(false);
  const [sort, setSort] = useState("recent");
  const [open, setOpen] = useState(false);

  useEffect(() => setQ(search.q), [search.q]);

  const list = useMemo(() => {
    const s = q.toLowerCase();
    return docs
      .filter((d) => !s || [d.title, d.author, d.keywords, d.description, d.source].join(" ").toLowerCase().includes(s))
      .filter((d) => !type || d.type === type)
      .filter((d) => !subject || d.subjectId === subject)
      .filter((d) => !storage || (storage === "file" ? !!d.attachmentId : storage === "link" ? !d.attachmentId && !!d.url : !d.attachmentId && !d.url))
      .filter((d) => !fav || d.favorite)
      .sort((a, b) => (sort === "title" ? a.title.localeCompare(b.title, "fr") : sort === "year" ? (b.year || "").localeCompare(a.year || "") : b.createdAt.localeCompare(a.createdAt)));
  }, [docs, q, type, subject, storage, fav, sort]);

  const files = docs.filter((d) => d.attachmentId).length;
  const links = docs.filter((d) => !d.attachmentId && d.url).length;

  return (
    <div>
      <PageHeader title="Bibliothèque" subtitle={`${docs.length} ressource(s) · ${files} fichier(s) sur l'appareil · ${links} lien(s) externe(s)`} actions={<Button onClick={() => setOpen(true)}><Plus className="size-4" />Ajouter</Button>} />
      <div className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Titre, auteur, mots-clés…" className="pl-9" aria-label="Rechercher une ressource" />
        </div>
        <select aria-label="Type" className={selectCls} value={type} onChange={(e) => setType(e.target.value)}><option value="">Tous les types</option>{DOC_TYPES.map((t) => <option key={t}>{t}</option>)}</select>
        <select aria-label="Matière" className={selectCls} value={subject} onChange={(e) => setSubject(e.target.value)}><option value="">Toutes les matières</option>{subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
        <select aria-label="Stockage" className={selectCls} value={storage} onChange={(e) => setStorage(e.target.value)}><option value="">Fichiers et liens</option><option value="file">Fichiers sur l'appareil</option><option value="link">Liens externes</option><option value="meta">Références seules</option></select>
        <select aria-label="Trier" className={selectCls} value={sort} onChange={(e) => setSort(e.target.value)}><option value="recent">Plus récents</option><option value="title">Titre (A-Z)</option><option value="year">Année</option></select>
      </div>
      <Button variant={fav ? "default" : "outline"} size="sm" className="mb-4" onClick={() => setFav((v) => !v)}><Star className="size-4" />Favoris uniquement</Button>
      <Section>
        {docs.length === 0 ? (
          <EmptyState icon={<Library />} title="Ta bibliothèque est vide" text="Ajoute un fichier (stocké sur l'appareil), un lien Internet ou une référence bibliographique." action={<Button onClick={() => setOpen(true)}>Ajouter une ressource</Button>} />
        ) : list.length ? (
          <ul className="divide-y divide-border">{list.map((d) => <DocumentRow key={d.id} doc={d} subjectName={subjects.find((s) => s.id === d.subjectId)?.name} chapterTitle={chapters.find((c) => c.id === d.chapterId)?.title} />)}</ul>
        ) : (
          <p className="text-sm text-muted-foreground">Aucune ressource pour ces filtres.</p>
        )}
      </Section>
      <DocumentDialog open={open} onOpenChange={setOpen} />
    </div>
  );
}
