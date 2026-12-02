import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Search, Sparkles, Star, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader, Section, Pill, Field, selectCls } from "@/components/cc/ui";
import { Pomodoro } from "@/components/cc/Pomodoro";
import { METHODS, CATEGORIES, EVIDENCE_LABEL, recommend, type AssistantAnswers } from "@/data/methods";
import { db } from "@/lib/db";
import { useChapters, useSubjectMap } from "@/hooks/use-data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/academie/")({
  head: () => ({
    meta: [
      { title: "Académie d'apprentissage — Campus Companion" },
      { name: "description", content: "Apprendre à apprendre : fiches détaillées des méthodes de compréhension, mémorisation, révision et organisation." },
      { property: "og:title", content: "Académie d'apprentissage — Campus Companion" },
      { property: "og:description", content: "Apprendre à apprendre : fiches détaillées des méthodes de compréhension, mémorisation, révision et organisation." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Academy,
});

const GOALS: [AssistantAnswers["goal"], string][] = [["comprendre", "Comprendre une notion"], ["memoriser", "Mémoriser durablement"], ["reviser", "Réviser avant un examen"], ["exercer", "M'entraîner / appliquer"], ["organiser", "Mieux m'organiser"]];
const CONTENTS: [AssistantAnswers["content"], string][] = [["mecanismes", "Mécanismes, processus"], ["faits", "Faits, définitions, valeurs"], ["listes", "Listes, classifications"], ["problemes", "Exercices, calculs"], ["cas", "Cas cliniques / pratiques"], ["textes", "Textes longs, polycopiés"], ["schemas", "Schémas, systèmes"]];
const STRUGGLES: [AssistantAnswers["struggle"], string][] = [["comprehension", "Je ne comprends pas bien"], ["oubli", "J'oublie vite"], ["concentration", "Je me concentre mal"], ["procrastination", "Je repousse le travail"], ["application", "Je n'arrive pas à appliquer"], ["temps", "Je manque de temps"]];

function Academy() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [onlyFav, setOnlyFav] = useState(false);
  const favs = useLiveQuery(() => db.learningMethods.toArray(), []) ?? [];
  const favSet = new Set(favs.map((f) => f.id));
  const [a, setA] = useState<AssistantAnswers>({ goal: "memoriser", content: "faits", struggle: "oubli", minutes: 30 });
  const [showReco, setShowReco] = useState(false);
  const chapters = useChapters();
  const subjects = useSubjectMap();
  const reco = useMemo(() => recommend(a), [a]);
  const linked = useMemo(() => {
    if (a.goal === "reviser" || a.goal === "memoriser") return chapters.filter((c) => c.status !== "non" && c.mastery <= 3).sort((x, y) => (x.nextReview || "9999").localeCompare(y.nextReview || "9999")).slice(0, 5);
    if (a.goal === "comprendre") return chapters.filter((c) => c.status === "progress" || c.status === "non").slice(0, 5);
    return chapters.filter((c) => c.difficulty >= 3).slice(0, 5);
  }, [a.goal, chapters]);

  const list = METHODS.filter((m) => (!cat || m.category === cat) && (!onlyFav || favSet.has(m.id)) && (!q || (m.name + m.definition + m.category).toLowerCase().includes(q.toLowerCase())));

  return (
    <div className="grid grid-cols-1 gap-5">
      <PageHeader title="Académie d'apprentissage" subtitle="Apprendre à apprendre — des méthodes expliquées, avec leurs preuves et leurs limites." />
      <div className="rounded-2xl border border-border bg-secondary/50 p-4 text-sm">
        Les méthodes ne se valent pas pour tous les objectifs. Le <b>rappel actif</b> et la <b>pratique espacée</b> disposent des preuves les plus solides (Dunlosky et al., 2013). Chaque fiche indique le niveau de preuve :{" "}
        <Pill tone="good">{EVIDENCE_LABEL.solide}</Pill> <Pill tone="primary">{EVIDENCE_LABEL.modérée}</Pill> <Pill>{EVIDENCE_LABEL.contextuelle}</Pill>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Section title={<span className="flex items-center gap-2"><Wand2 className="size-5 text-primary" />Assistant de choix des méthodes</span>}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Quel est ton objectif ?" htmlFor="as-goal"><select id="as-goal" className={selectCls} value={a.goal} onChange={(e) => setA({ ...a, goal: e.target.value as AssistantAnswers["goal"] })}>{GOALS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
            <Field label="Quel type de contenu étudies-tu ?" htmlFor="as-content"><select id="as-content" className={selectCls} value={a.content} onChange={(e) => setA({ ...a, content: e.target.value as AssistantAnswers["content"] })}>{CONTENTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
            <Field label="Quelle est ta difficulté ?" htmlFor="as-struggle"><select id="as-struggle" className={selectCls} value={a.struggle} onChange={(e) => setA({ ...a, struggle: e.target.value as AssistantAnswers["struggle"] })}>{STRUGGLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
            <Field label="Combien de temps as-tu ?" htmlFor="as-time"><select id="as-time" className={selectCls} value={a.minutes} onChange={(e) => setA({ ...a, minutes: Number(e.target.value) })}>{[10, 20, 30, 45, 60, 120].map((m) => <option key={m} value={m}>{m < 60 ? `${m} minutes` : `${m / 60} h`}</option>)}</select></Field>
          </div>
          <Button className="mt-4" onClick={() => setShowReco(true)}><Sparkles className="size-4" />Recommander des méthodes</Button>
          {showReco && (
            <div className="mt-4 grid gap-3">
              {reco.length === 0 && <p className="text-sm text-muted-foreground">Aucune méthode ne correspond bien : essaie un autre temps disponible.</p>}
              {reco.map(({ method: m }, i) => (
                <div key={m.id} className="rounded-xl border border-border p-3">
                  <div className="flex flex-wrap items-center gap-2"><span className="text-xl">{m.emoji}</span><b>{i + 1}. {m.name}</b><Pill tone={m.evidence === "solide" ? "good" : m.evidence === "modérée" ? "primary" : "muted"}>{EVIDENCE_LABEL[m.evidence]}</Pill></div>
                  <p className="mt-1 text-sm text-muted-foreground">{m.definition}</p>
                  <p className="mt-1 text-sm"><b>Pour commencer :</b> {m.steps.slice(0, 3).join(" → ")}</p>
                  <Button size="sm" variant="link" className="px-0" asChild><Link to="/academie/$methodId" params={{ methodId: m.id }}>Voir la fiche complète</Link></Button>
                </div>
              ))}
              {reco.length > 0 && (
                <div className="rounded-xl bg-muted p-3 text-sm">
                  <b>Chapitres concernés dans « Mes cours »</b>
                  {linked.length ? (
                    <ul className="mt-1 grid gap-1">{linked.map((c) => <li key={c.id}><Link to="/chapitre/$chapterId" params={{ chapterId: c.id }} className="text-primary underline">{c.title}</Link> <span className="text-xs text-muted-foreground">({subjects.get(c.subjectId)?.name})</span></li>)}</ul>
                  ) : (
                    <p className="text-muted-foreground">Aucun chapitre correspondant pour l'instant.</p>
                  )}
                </div>
              )}
            </div>
          )}
        </Section>
        <Pomodoro />
      </div>

      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher une méthode…" className="pl-9" aria-label="Rechercher une méthode" />
        </div>
        <select aria-label="Catégorie" className={`${selectCls} sm:w-48`} value={cat} onChange={(e) => setCat(e.target.value)}><option value="">Toutes les catégories</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
        <Button variant={onlyFav ? "default" : "outline"} onClick={() => setOnlyFav((v) => !v)}><Star className="size-4" />Favoris</Button>
      </div>

      {CATEGORIES.filter((c) => list.some((m) => m.category === c)).map((c) => (
        <div key={c}>
          <h2 className="mb-3 text-lg font-semibold">{c}</h2>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {list.filter((m) => m.category === c).map((m) => (
              <Link key={m.id} to="/academie/$methodId" params={{ methodId: m.id }} className="rounded-2xl border border-border bg-card p-4 shadow-soft transition-transform hover:-translate-y-0.5">
                <div className="flex items-start justify-between gap-2"><span className="text-2xl">{m.emoji}</span>{favSet.has(m.id) && <Star className="size-4 fill-highlight text-highlight-foreground" />}</div>
                <div className="mt-1 font-semibold">{m.name}</div>
                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{m.definition}</p>
                <Pill className={cn("mt-2")} tone={m.evidence === "solide" ? "good" : m.evidence === "modérée" ? "primary" : "muted"}>{EVIDENCE_LABEL[m.evidence]}</Pill>
              </Link>
            ))}
          </div>
        </div>
      ))}
      {!list.length && <p className="text-sm text-muted-foreground">Aucune méthode trouvée.</p>}
    </div>
  );
}
