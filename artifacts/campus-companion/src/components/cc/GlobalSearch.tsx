import { Link } from "@tanstack/react-router";
import { useLiveQuery } from "dexie-react-hooks";
import { useEffect, useMemo, useRef, useState } from "react";
import { BookOpen, FileText, Search, X } from "lucide-react";
import { db, type Chapter, type DocumentItem, type Exam, type Grade, type Subject } from "@/lib/db";
import { cn } from "@/lib/utils";

type SearchHit = {
  id: string;
  title: string;
  eyebrow: string;
  excerpt: string;
  kind: "chapter" | "document" | "subject" | "grade" | "exam";
  chapterId?: string;
};

const normalize = (text: string) => text.toLocaleLowerCase("fr").normalize("NFD").replace(/[\u0300-\u036f]/g, "");

function makeExcerpt(source: string, terms: string[]) {
  const clean = source.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  if (!clean) return "Aucun aperçu enregistré pour cet élément.";
  const normalized = normalize(clean);
  const positions = terms.map((term) => normalized.indexOf(term)).filter((position) => position >= 0);
  const at = positions.length ? Math.max(0, Math.min(...positions) - 48) : 0;
  const excerpt = clean.slice(at, at + 150).trim();
  return `${at > 0 ? "…" : ""}${excerpt}${at + 150 < clean.length ? "…" : ""}`;
}

export function GlobalSearch() {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const localData = useLiveQuery(async () => {
    const [subjects, chapters, documents, grades, exams] = await Promise.all([
      db.subjects.toArray(),
      db.chapters.toArray(),
      db.documents.toArray(),
      db.grades.toArray(),
      db.exams.toArray(),
    ]);
    return { subjects, chapters, documents, grades, exams };
  }, []);

  const hits = useMemo(() => {
    const terms = normalize(query).trim().split(/\s+/).filter(Boolean);
    if (!terms.length || !localData) return [];
    const subjectMap = new Map<string, Subject>(localData.subjects.map((subject) => [subject.id, subject] as const));
    const found: SearchHit[] = [];
    for (const chapter of localData.chapters as Chapter[]) {
      const subject = subjectMap.get(chapter.subjectId);
      const fields = [chapter.title, chapter.description, chapter.contentText, chapter.notes, subject?.name ?? ""];
      const searchable = normalize(fields.join(" "));
      if (terms.every((term) => searchable.includes(term))) {
        const content = [chapter.contentText, chapter.notes, chapter.description, subject?.name].filter(Boolean).join(" ");
        const titleMatch = terms.some((term) => normalize(chapter.title).includes(term));
        found.push({
          id: chapter.id,
          title: chapter.title || "Chapitre sans titre",
          eyebrow: `${subject?.name ?? "Cours"} · Chapitre`,
          excerpt: makeExcerpt(titleMatch ? content : `${chapter.title}. ${content}`, terms),
          kind: "chapter",
          chapterId: chapter.id,
        });
      }
    }
    for (const subject of localData.subjects as Subject[]) {
      const searchable = normalize([subject.name, subject.code, subject.description, subject.teacher].join(" "));
      if (terms.every((term) => searchable.includes(term))) {
        found.push({
          id: subject.id,
          title: subject.name || "Cours sans titre",
          eyebrow: [subject.code, subject.teacher].filter(Boolean).join(" · ") || "Matière",
          excerpt: makeExcerpt(subject.description || subject.teacher, terms),
          kind: "subject",
        });
      }
    }
    for (const document of localData.documents as DocumentItem[]) {
      const fields = [document.title, document.author, document.description, document.source, document.keywords];
      if (terms.every((term) => normalize(fields.join(" ")).includes(term))) {
        found.push({
          id: document.id,
          title: document.title || "Document sans titre",
          eyebrow: [document.type || "Document", document.author].filter(Boolean).join(" · "),
          excerpt: makeExcerpt([document.description, document.source, document.keywords].filter(Boolean).join(" "), terms),
          kind: "document",
        });
      }
    }
    for (const grade of localData.grades as Grade[]) {
      const subject = subjectMap.get(grade.subjectId);
      const searchable = normalize([grade.label, grade.notes, subject?.name ?? ""].join(" "));
      if (terms.every((term) => searchable.includes(term))) {
        found.push({
          id: grade.id,
          title: grade.label || "Note sans intitulé",
          eyebrow: `${subject?.name ?? "Notes"} · Note saisie`,
          excerpt: makeExcerpt(grade.notes || `${grade.score}/${grade.outOf} · coefficient ${grade.coefficient}`, terms),
          kind: "grade",
        });
      }
    }
    for (const exam of localData.exams as Exam[]) {
      const subject = subjectMap.get(exam.subjectId);
      const searchable = normalize([exam.title, exam.notes, subject?.name ?? ""].join(" "));
      if (terms.every((term) => searchable.includes(term))) {
        found.push({
          id: exam.id,
          title: exam.title || "Examen sans intitulé",
          eyebrow: `${subject?.name ?? "Examens"} · ${exam.date}`,
          excerpt: makeExcerpt(exam.notes, terms),
          kind: "exam",
        });
      }
    }
    return found.slice(0, 8);
  }, [query, localData]);

  const searching = query.trim().length > 0;
  const showPanel = open && searching;

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  useEffect(() => setActiveIndex(0), [query]);

  const close = () => {
    setOpen(false);
    setQuery("");
    inputRef.current?.blur();
  };

  return (
    <div ref={rootRef} className="relative mx-auto w-full max-w-2xl">
      <label htmlFor="campus-global-search" className="sr-only">Rechercher dans tes cours et ta bibliothèque</label>
      <div className={cn(
        "flex h-11 items-center gap-2.5 rounded-xl border bg-card px-3 text-foreground transition-colors",
        open ? "border-primary/50 ring-2 ring-primary/10" : "border-border hover:border-primary/30",
      )}>
        <Search className="size-5 shrink-0 text-primary/80" aria-hidden="true" />
        <input
          ref={inputRef}
          id="campus-global-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onFocus={() => setOpen(true)}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setOpen(false);
              inputRef.current?.blur();
            } else if (event.key === "ArrowDown" && showPanel && hits.length) {
              event.preventDefault();
              setActiveIndex((index) => Math.min(index + 1, hits.length - 1));
            } else if (event.key === "ArrowUp" && showPanel && hits.length) {
              event.preventDefault();
              setActiveIndex((index) => Math.max(0, index - 1));
            } else if (event.key === "Enter" && showPanel && hits[activeIndex]) {
              document.getElementById(`search-hit-${hits[activeIndex].id}`)?.click();
            }
          }}
          placeholder="Rechercher un cours, une note, un document…"
          autoComplete="off"
          aria-expanded={showPanel}
          aria-controls="campus-search-results"
          aria-activedescendant={showPanel && hits[activeIndex] ? `search-hit-${hits[activeIndex].id}` : undefined}
          role="combobox"
          aria-autocomplete="list"
          className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground/80"
        />
        {query ? (
          <button type="button" onClick={() => { setQuery(""); setOpen(true); inputRef.current?.focus(); }} className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground" aria-label="Effacer la recherche">
            <X className="size-4" aria-hidden="true" />
          </button>
        ) : (
          <kbd className="hidden rounded-md border border-border bg-muted px-1.5 py-0.5 text-xs text-muted-foreground sm:inline">⌘ K</kbd>
        )}
      </div>

      {showPanel && (
        <div id="campus-search-results" role="listbox" aria-label="Résultats de recherche" className="absolute left-0 right-0 top-[calc(100%+0.5rem)] z-50 max-h-[min(70vh,32rem)] overflow-y-auto rounded-2xl border border-border bg-popover p-2 shadow-[0_18px_50px_-20px_color-mix(in_oklab,var(--primary)_35%,transparent)]">
          {!localData ? (
            <div className="flex animate-pulse items-center gap-3 rounded-xl p-4 text-base text-muted-foreground" aria-live="polite">
              <span className="size-8 rounded-lg bg-muted" />
              Recherche dans tes données locales…
            </div>
          ) : hits.length ? (
            <>
              <div className="px-3 pb-2 pt-1 text-base font-bold uppercase tracking-[0.12em] text-muted-foreground">Résultats locaux</div>
              {hits.map((hit, index) => {
                const Icon = hit.kind === "chapter" || hit.kind === "subject" ? BookOpen : FileText;
                const shared = {
                  id: `search-hit-${hit.id}`,
                  role: "option" as const,
                  "aria-selected": index === activeIndex,
                  onMouseEnter: () => setActiveIndex(index),
                  onClick: close,
                  className: cn(
                    "flex w-full items-start gap-3 rounded-xl px-3 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    index === activeIndex ? "bg-accent/75" : "hover:bg-muted/70",
                  ),
                };
                const content = (
                  <>
                    <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-secondary text-secondary-foreground">
                      <Icon className="size-4.5" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-base font-bold text-foreground">{hit.title}</span>
                      <span className="mt-0.5 block text-base font-semibold text-primary">{hit.eyebrow}</span>
                      <span className="mt-1.5 line-clamp-2 block text-base leading-relaxed text-muted-foreground">{hit.excerpt}</span>
                    </span>
                  </>
                );
                return hit.kind === "chapter" && hit.chapterId ? (
                  <Link key={`${hit.kind}-${hit.id}`} to="/chapitre/$chapterId" params={{ chapterId: hit.chapterId }} {...shared}>
                    {content}
                  </Link>
                ) : hit.kind === "subject" ? (
                  <Link key={`${hit.kind}-${hit.id}`} to="/cours/$subjectId" params={{ subjectId: hit.id }} {...shared}>
                    {content}
                  </Link>
                ) : hit.kind === "grade" ? (
                  <Link key={`${hit.kind}-${hit.id}`} to="/notes" {...shared}>
                    {content}
                  </Link>
                ) : hit.kind === "exam" ? (
                  <Link key={`${hit.kind}-${hit.id}`} to="/agenda" search={{ view: "examens" }} {...shared}>
                    {content}
                  </Link>
                ) : (
                  <Link key={`${hit.kind}-${hit.id}`} to="/bibliotheque" search={{ q: hit.title }} {...shared}>
                    {content}
                  </Link>
                );
              })}
              <div className="px-3 pb-1 pt-2 text-base text-muted-foreground">Appuie sur les flèches pour parcourir les résultats.</div>
            </>
          ) : (
            <div className="px-5 py-7 text-center" aria-live="polite">
              <span className="mx-auto mb-3 flex size-11 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground">
                <Search className="size-5" aria-hidden="true" />
              </span>
              <p className="font-display text-lg font-semibold">Rien trouvé pour l’instant</p>
              <p className="mt-1 text-base leading-relaxed text-muted-foreground">Essaie un titre, un nom de cours ou un mot de tes notes et documents enregistrés.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
