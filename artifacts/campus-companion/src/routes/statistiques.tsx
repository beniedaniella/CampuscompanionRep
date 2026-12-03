import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader, Section, Stat } from "@/components/cc/ui";
import { useChapters, useSubjects, useTasks } from "@/hooks/use-data";
import { db, CHAPTER_STATUSES, type RevisionHistory, type StudySession } from "@/lib/db";
import { addDays, fmtDate, fmtMinutes, startOfWeek, today } from "@/lib/dates";
import { renderPdf } from "@/lib/exporters";
import { weightedAverage } from "@/lib/grades";
import { Link } from "@tanstack/react-router";

export const Route = createFileRoute("/statistiques")({
  head: () => ({
    meta: [
      { title: "Statistiques — Campus Companion" },
      { name: "description", content: "Progression par matière, révisions, temps d'étude et travaux, avec graphiques." },
      { property: "og:title", content: "Statistiques — Campus Companion" },
      { property: "og:description", content: "Progression par matière, révisions, temps d'étude et travaux, avec graphiques." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Stats,
});

const tip = { contentStyle: { background: "var(--card)", border: "1px solid var(--border)", borderRadius: 12, color: "var(--foreground)" } };

function Stats() {
  const subjects = useSubjects();
  const chapters = useChapters();
  const tasks = useTasks();
  const history = useLiveQuery(() => db.revisionHistory.toArray(), [], [] as RevisionHistory[]);
  const sessions = useLiveQuery(() => db.studySessions.toArray(), [], [] as StudySession[]);
  const grades = useLiveQuery(() => db.grades.toArray(), []) ?? [];
  const gradeAvg = weightedAverage(grades);
  const t = today();

  const totalMin = sessions.reduce((a, s) => a + s.minutes, 0);
  const overdue = chapters.filter((c) => c.nextReview && c.nextReview < t).length;
  const tasksDone = tasks.filter((x) => x.status === "done").length;
  const tasksLate = tasks.filter((x) => x.status !== "done" && x.dueDate && x.dueDate < t).length;

  const bySubject = subjects.map((s) => {
    const ch = chapters.filter((c) => c.subjectId === s.id);
    const ok = ch.filter((c) => c.status === "understood" || c.status === "mastered").length;
    return { name: s.name.length > 14 ? s.name.slice(0, 13) + "…" : s.name, progression: ch.length ? Math.round((ok / ch.length) * 100) : 0, color: s.color, chapitres: ch.length };
  });
  const statusData = CHAPTER_STATUSES.map(([v, l], i) => ({ name: l, value: chapters.filter((c) => c.status === v).length, fill: `var(--chart-${(i % 5) + 1})` })).filter((d) => d.value > 0);
  const weeks = useMemo(() => {
    const start = startOfWeek(addDays(t, -7 * 11));
    return Array.from({ length: 12 }, (_, i) => {
      const from = addDays(start, i * 7);
      const to = addDays(from, 6);
      return {
        semaine: fmtDate(from, { day: "numeric", month: "short" }),
        révisions: history.filter((h) => h.date >= from && h.date <= to).length,
        minutes: sessions.filter((s) => s.date >= from && s.date <= to).reduce((a, s) => a + s.minutes, 0),
      };
    });
  }, [history, sessions, t]);
  const avgRating = history.length ? (history.reduce((a, h) => a + h.rating, 0) / history.length).toFixed(1) : "—";

  const exportPdf = () => {
    const rows = bySubject.map((s) => `<li>${s.name} : ${s.progression}% (${s.chapitres} chapitres)</li>`).join("");
    renderPdf(
      "Bilan d'études",
      [`Généré le ${fmtDate(t)}`, "Indicateurs personnels — ce ne sont pas des notes officielles de l'université."],
      `<h2>Synthèse</h2><ul><li>Matières : ${subjects.length}</li><li>Chapitres : ${chapters.length} (non commencés : ${chapters.filter((c) => c.status === "non").length}, étudiés : ${chapters.filter((c) => c.status !== "non").length}, maîtrisés : ${chapters.filter((c) => c.status === "mastered").length})</li><li>Révisions réalisées : ${history.length} — en retard : ${overdue}</li><li>Temps d'étude : ${fmtMinutes(totalMin)}</li><li>Travaux terminés : ${tasksDone} — en retard : ${tasksLate}</li></ul><h2>Progression par matière</h2><ul>${rows}</ul><h2>12 dernières semaines</h2><table><tr><th>Semaine</th><th>Révisions</th><th>Minutes</th></tr>${weeks.map((w) => `<tr><td>${w.semaine}</td><td>${w.révisions}</td><td>${w.minutes}</td></tr>`).join("")}</table>`,
      `bilan-campus-companion-${t}.pdf`,
    );
  };

  return (
    <div className="grid grid-cols-1 gap-5">
      <PageHeader title="Statistiques" subtitle="Un aperçu de ton activité enregistrée dans Campus Companion." actions={<Button variant="outline" onClick={exportPdf}>Bilan PDF</Button>} />
      <div className="flex gap-2 rounded-2xl border border-border bg-muted/60 p-3 text-xs text-muted-foreground"><Info className="size-4 shrink-0" />Ces indicateurs reflètent ton auto-évaluation et ton activité. Ce ne sont pas des notes officielles de l'université.</div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Link to="/notes" className="contents"><Stat label="Moyenne des notes" value={gradeAvg === null ? "—" : `${gradeAvg.toFixed(2).replace(".", ",")}/20`} hint="Voir Notes d'examen" /></Link>
        <Stat label="Matières" value={subjects.length} />
        <Stat label="Chapitres" value={chapters.length} />
        <Stat label="Non commencés" value={chapters.filter((c) => c.status === "non").length} />
        <Stat label="Étudiés" value={chapters.filter((c) => c.status !== "non").length} />
        <Stat label="Maîtrisés" value={chapters.filter((c) => c.status === "mastered").length} tone="good" />
        <Stat label="Révisions réalisées" value={history.length} hint={`Résultat moyen ${avgRating}/4`} />
        <Stat label="Révisions en retard" value={overdue} tone={overdue ? "warn" : "default"} />
        <Stat label="Temps d'étude" value={fmtMinutes(totalMin)} />
        <Stat label="Travaux terminés" value={tasksDone} tone="good" />
        <Stat label="Travaux en retard" value={tasksLate} tone={tasksLate ? "warn" : "default"} />
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Section title="Progression par matière (% compris ou maîtrisés)">
          {bySubject.length ? (
            <div className="h-64"><ResponsiveContainer><BarChart data={bySubject}><CartesianGrid strokeDasharray="3 3" stroke="var(--border)" /><XAxis dataKey="name" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} /><YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} /><Tooltip {...tip} /><Bar dataKey="progression" radius={[8, 8, 0, 0]}>{bySubject.map((s) => <Cell key={s.name} fill={s.color} />)}</Bar></BarChart></ResponsiveContainer></div>
          ) : <p className="text-sm text-muted-foreground">Aucune matière.</p>}
        </Section>
        <Section title="Répartition des chapitres par statut">
          {statusData.length ? (
            <div className="h-64"><ResponsiveContainer><PieChart><Pie data={statusData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85} paddingAngle={3} /><Tooltip {...tip} /><Legend wrapperStyle={{ fontSize: 12 }} /></PieChart></ResponsiveContainer></div>
          ) : <p className="text-sm text-muted-foreground">Aucun chapitre.</p>}
        </Section>
        <Section title="Évolution : révisions par semaine" className="lg:col-span-2">
          <div className="h-64"><ResponsiveContainer><LineChart data={weeks}><CartesianGrid strokeDasharray="3 3" stroke="var(--border)" /><XAxis dataKey="semaine" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} /><YAxis yAxisId="l" allowDecimals={false} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} /><YAxis yAxisId="r" orientation="right" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} /><Tooltip {...tip} /><Legend wrapperStyle={{ fontSize: 12 }} /><Line yAxisId="l" type="monotone" dataKey="révisions" stroke="var(--chart-1)" strokeWidth={3} dot={false} /><Line yAxisId="r" type="monotone" dataKey="minutes" stroke="var(--chart-3)" strokeWidth={3} dot={false} /></LineChart></ResponsiveContainer></div>
        </Section>
      </div>
    </div>
  );
}
