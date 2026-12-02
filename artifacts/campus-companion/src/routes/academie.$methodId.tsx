import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowLeft, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Section, Pill } from "@/components/cc/ui";
import { Pomodoro } from "@/components/cc/Pomodoro";
import { methodById, EVIDENCE_LABEL } from "@/data/methods";
import { db } from "@/lib/db";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/academie/$methodId")({
  loader: ({ params }) => {
    const m = methodById(params.methodId);
    if (!m) throw notFound();
    return { name: m.name, definition: m.definition };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: loaderData ? `${loaderData.name} — Académie d'apprentissage` : "Méthode — Campus Companion" },
      { name: "description", content: loaderData?.definition ?? "Fiche méthode de l'Académie d'apprentissage." },
      { property: "og:title", content: loaderData ? `${loaderData.name} — Campus Companion` : "Méthode — Campus Companion" },
      { property: "og:description", content: loaderData?.definition ?? "Fiche méthode de l'Académie d'apprentissage." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  notFoundComponent: () => (
    <div className="p-6 text-center"><p className="font-semibold">Méthode introuvable</p><Button className="mt-3" asChild><Link to="/academie">Retour à l'Académie</Link></Button></div>
  ),
  errorComponent: () => <div className="p-6 text-center">Cette fiche n'a pas pu s'afficher.</div>,
  component: MethodPage,
});

function List({ items }: { items: string[] }) {
  return <ul className="grid list-disc gap-1 pl-5 text-sm">{items.map((x) => <li key={x}>{x}</li>)}</ul>;
}

function MethodPage() {
  const { methodId } = Route.useParams();
  const m = methodById(methodId);
  const fav = useLiveQuery(() => db.learningMethods.get(methodId), [methodId]);
  if (!m) return null;
  return (
    <div className="grid grid-cols-1 gap-5">
      <Link to="/academie" className="flex w-fit items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" />Académie</Link>
      <div className="rounded-3xl bg-hero p-5 shadow-soft">
        <div className="flex flex-wrap items-center gap-2"><Pill tone="primary">{m.category}</Pill><Pill tone={m.evidence === "solide" ? "good" : m.evidence === "modérée" ? "primary" : "muted"}>{EVIDENCE_LABEL[m.evidence]}</Pill></div>
        <h1 className="mt-2 text-3xl font-semibold">{m.emoji} {m.name}</h1>
        <p className="mt-2 max-w-3xl">{m.definition}</p>
        <Button className="mt-3" variant={fav ? "default" : "outline"} onClick={() => (fav ? db.learningMethods.delete(m.id) : db.learningMethods.put({ id: m.id, createdAt: new Date().toISOString() }))}>
          <Star className={cn("size-4", fav && "fill-current")} />{fav ? "Dans mes favoris" : "Ajouter aux favoris"}
        </Button>
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Section title="Objectif"><p className="text-sm">{m.objective}</p></Section>
        <Section title="Principe de fonctionnement"><p className="text-sm">{m.principle}</p></Section>
        <Section title="Explication détaillée" className="lg:col-span-2"><p className="text-sm">{m.details}</p></Section>
        <Section title="Application étape par étape" className="lg:col-span-2">
          <ol className="grid gap-2">{m.steps.map((s, i) => <li key={s} className="flex gap-3 text-sm"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">{i + 1}</span>{s}</li>)}</ol>
        </Section>
        <Section title="Exemple concret"><p className="text-sm">{m.example}</p></Section>
        <Section title="Exemple en études médicales"><p className="text-sm">{m.medicalExample}</p></Section>
        <Section title="Avantages"><List items={m.advantages} /></Section>
        <Section title="Limites"><List items={m.limits} /></Section>
        <Section title="Erreurs fréquentes"><List items={m.mistakes} /></Section>
        <Section title="Quand l'utiliser"><p className="text-sm">{m.whenToUse}</p></Section>
        <Section title="Méthodes complémentaires">
          <div className="flex flex-wrap gap-2">{m.complementary.map((id) => { const c = methodById(id); return c ? <Link key={id} to="/academie/$methodId" params={{ methodId: id }} className="rounded-full border border-border bg-card px-3 py-1 text-sm font-semibold hover:bg-muted">{c.emoji} {c.name}</Link> : null; })}</div>
        </Section>
        <Section title="Exercice d'application" className="border-highlight"><p className="text-sm">{m.exercise}</p></Section>
        <Section title="Références scientifiques" className="lg:col-span-2">
          {m.references.length ? <ul className="grid gap-1.5 text-xs text-muted-foreground">{m.references.map((r) => <li key={r}>{r}</li>)}</ul> : <p className="text-sm text-muted-foreground">Pas de référence scientifique spécifique identifiée pour cette méthode : son intérêt repose surtout sur l'usage pratique.</p>}
        </Section>
      </div>
      {m.id === "pomodoro" && <Pomodoro />}
    </div>
  );
}
