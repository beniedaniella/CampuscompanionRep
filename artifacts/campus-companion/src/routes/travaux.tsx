import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowLeft, ArrowRight, Check, ChevronDown, ClipboardList, Paperclip, Pencil, Plus, Trash2, Users, X, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader, Section, EmptyState, Pill, Dot, ProgressBar, selectCls } from "@/components/cc/ui";
import { TaskDialog } from "@/components/cc/forms";
import { useSubjectMap, useTasks } from "@/hooks/use-data";
import { db, stamp, touch, PRIORITY_LABEL, TASK_TYPES, type Task, type TaskStatus } from "@/lib/db";
import { addAttachment, deleteTask, fmtSize, openBlob } from "@/lib/actions";
import { daysBetween, fmtDate, fmtMinutes, today } from "@/lib/dates";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/travaux")({
  head: () => ({
    meta: [
      { title: "Travaux — Campus Companion" },
      { name: "description", content: "Devoirs, exposés, TP, rapports et projets en liste ou Kanban, avec checklist d'étapes." },
      { property: "og:title", content: "Travaux — Campus Companion" },
      { property: "og:description", content: "Devoirs, exposés, TP, rapports et projets en liste ou Kanban, avec checklist d'étapes." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Travaux,
});

const COLS: [TaskStatus, string][] = [["todo", "À faire"], ["progress", "En cours"], ["done", "Terminé"]];

function Travaux() {
  const tasks = useTasks();
  const subjects = useSubjectMap();
  const [view, setView] = useState<"liste" | "kanban">("liste");
  const [dlg, setDlg] = useState<{ open: boolean; task?: Task | undefined }>({ open: false });
  const [type, setType] = useState("");
  const [status, setStatus] = useState("open");
  const t = today();
  const list = tasks
    .filter((x) => !type || x.type === type)
    .filter((x) => view === "kanban" || status === "all" || (status === "open" ? x.status !== "done" : x.status === status))
    .sort((a, b) => (a.dueDate || "9999").localeCompare(b.dueDate || "9999") || b.priority - a.priority);

  return (
    <div>
      <PageHeader title="Travaux universitaires" subtitle="Devoirs, exposés, TP, rapports, projets et lectures." actions={<Button onClick={() => setDlg({ open: true })}><Plus className="size-4" />Travail</Button>} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Tabs value={view} onValueChange={(v) => setView(v as "liste" | "kanban")}>
          <TabsList><TabsTrigger value="liste">Liste</TabsTrigger><TabsTrigger value="kanban">Kanban</TabsTrigger></TabsList>
        </Tabs>
        <select aria-label="Filtrer par type" className={`${selectCls} w-44`} value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">Tous les types</option>
          {TASK_TYPES.map((x) => <option key={x}>{x}</option>)}
        </select>
        {view === "liste" && (
          <select aria-label="Filtrer par statut" className={`${selectCls} w-40`} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="open">Non terminés</option><option value="all">Tous</option><option value="todo">À faire</option><option value="progress">En cours</option><option value="done">Terminés</option>
          </select>
        )}
      </div>

      {tasks.length === 0 ? (
        <Section><EmptyState icon={<ClipboardList />} title="Aucun travail enregistré" text="Ajoute un devoir, un exposé ou un projet avec sa date limite et ses étapes." action={<Button onClick={() => setDlg({ open: true })}>Nouveau travail</Button>} /></Section>
      ) : view === "liste" ? (
        <div className="grid gap-3">
          {list.map((x) => <TaskCard key={x.id} task={x} subjectName={subjects.get(x.subjectId)?.name} subjectColor={subjects.get(x.subjectId)?.color} onEdit={() => setDlg({ open: true, task: x })} />)}
          {!list.length && <p className="text-sm text-muted-foreground">Aucun travail pour ce filtre.</p>}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          {COLS.map(([s, label]) => (
            <div key={s} className="rounded-2xl bg-muted/60 p-3">
              <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">{label}</h2><Pill>{list.filter((x) => x.status === s).length}</Pill></div>
              <div className="grid gap-2">
                {list.filter((x) => x.status === s).map((x) => <TaskCard key={x.id} task={x} subjectName={subjects.get(x.subjectId)?.name} subjectColor={subjects.get(x.subjectId)?.color} onEdit={() => setDlg({ open: true, task: x })} kanban />)}
              </div>
            </div>
          ))}
        </div>
      )}
      <TaskDialog open={dlg.open} onOpenChange={(o) => setDlg((p) => ({ ...p, open: o }))} task={dlg.task} />
    </div>
  );

}

function TaskCard({ task, subjectName, subjectColor, onEdit, kanban }: { task: Task; subjectName?: string | undefined; subjectColor?: string | undefined; onEdit: () => void; kanban?: boolean }) {
  const steps = useLiveQuery(() => db.taskSteps.where("taskId").equals(task.id).sortBy("order"), [task.id]) ?? [];
  const atts = useLiveQuery(() => db.attachments.where("ownerId").equals(task.id).toArray(), [task.id]) ?? [];
  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const t = today();
  const late = task.status !== "done" && task.dueDate && task.dueDate < t;
  const done = steps.filter((s) => s.done).length;
  const idx = COLS.findIndex((c) => c[0] === task.status);
  const setStatus = async (s: TaskStatus) => {
    await db.tasks.put(touch({ ...task, status: s }));
    if (s === "done") toast.success("Travail terminé 🎉");
  };

  return (
    <div className={cn("rounded-2xl border border-border bg-card p-4 shadow-soft", late && "border-destructive/50")}>
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3">
        <button type="button" aria-label={task.status === "done" ? "Rouvrir" : "Marquer terminé"} onClick={() => setStatus(task.status === "done" ? "todo" : "done")} className={cn("mt-0.5 grid size-6 place-items-center rounded-full border-2", task.status === "done" ? "border-success bg-success text-primary-foreground" : "border-border")}>
          {task.status === "done" && <Check className="size-3.5" />}
        </button>
        <div className="min-w-0">
          <div className={cn("font-semibold", task.status === "done" && "text-muted-foreground line-through")}>{task.title}</div>
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            <Pill>{task.type}</Pill>
            {subjectName && <span className="flex items-center gap-1"><Dot color={subjectColor ?? "#999"} />{subjectName}</span>}
            {task.dueDate && <Pill tone={late ? "danger" : daysBetween(t, task.dueDate) <= 3 && task.status !== "done" ? "warn" : "muted"}>{late ? `En retard (${fmtDate(task.dueDate, { day: "numeric", month: "short" })})` : `Échéance ${fmtDate(task.dueDate, { day: "numeric", month: "short" })}`}</Pill>}
            <Pill tone={task.priority === 3 ? "danger" : "muted"}>{PRIORITY_LABEL[task.priority]}</Pill>
            {task.status === "progress" && <Pill tone="primary">En cours</Pill>}
            {task.members && <span className="flex items-center gap-1"><Users className="size-3" />{task.members}</span>}
          </div>
          {steps.length > 0 && <div className="mt-2 flex items-center gap-2"><ProgressBar value={(done / steps.length) * 100} className="flex-1" /><span className="text-xs text-muted-foreground">{done}/{steps.length}</span></div>}
        </div>
        <div className="flex shrink-0 gap-0.5">
          {kanban && idx > 0 && <Button size="icon" variant="ghost" aria-label="Colonne précédente" onClick={() => setStatus(COLS[idx - 1]![0])}><ArrowLeft className="size-4" /></Button>}
          {kanban && idx < 2 && <Button size="icon" variant="ghost" aria-label="Colonne suivante" onClick={() => setStatus(COLS[idx + 1]![0])}><ArrowRight className="size-4" /></Button>}
          <Button size="icon" variant="ghost" aria-label="Détails" onClick={() => setOpen((o) => !o)}><ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} /></Button>
        </div>
      </div>
      {open && (
        <div className="mt-3 grid gap-3 border-t border-border pt-3 text-sm">
          {task.description && <p className="whitespace-pre-wrap">{task.description}</p>}
          <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
            <div><span className="text-muted-foreground">Créé le</span><div className="font-semibold">{fmtDate(task.createdAt)}</div></div>
            <div><span className="text-muted-foreground">Temps estimé</span><div className="font-semibold">{fmtMinutes(task.estimatedMinutes)}</div></div>
            <div><span className="text-muted-foreground">Temps réel</span><div className="font-semibold">{fmtMinutes(task.actualMinutes)}</div></div>
            <div><span className="text-muted-foreground">Statut</span>
              <select aria-label="Statut" className="mt-0.5 w-full rounded-md border border-input bg-background px-1 py-0.5" value={task.status} onChange={(e) => setStatus(e.target.value as TaskStatus)}>{COLS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            </div>
          </div>
          {task.notes && <p className="rounded-xl bg-muted p-2 text-xs whitespace-pre-wrap">{task.notes}</p>}
          <div>
            <div className="mb-1 text-xs font-bold uppercase text-muted-foreground">Checklist des étapes</div>
            <ul className="grid gap-1">
              {steps.map((s) => (
                <li key={s.id} className="flex items-center gap-2">
                  <input type="checkbox" checked={s.done} onChange={() => db.taskSteps.put(touch({ ...s, done: !s.done }))} className="size-4 accent-primary" aria-label={s.label} />
                  <span className={cn("flex-1", s.done && "text-muted-foreground line-through")}>{s.label}</span>
                  <button type="button" aria-label={`Supprimer l'étape ${s.label}`} onClick={() => db.taskSteps.delete(s.id)} className="text-muted-foreground"><X className="size-3.5" /></button>
                </li>
              ))}
            </ul>
            <form className="mt-2 flex gap-2" onSubmit={async (e) => { e.preventDefault(); if (!label.trim()) return; await db.taskSteps.add(stamp({ taskId: task.id, label: label.trim(), done: false, order: Date.now() })); setLabel(""); }}>
              <Input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Nouvelle étape" className="h-9" aria-label="Nouvelle étape" />
              <Button type="submit" size="sm" variant="outline"><Plus className="size-4" /></Button>
            </form>
          </div>
          <div>
            <div className="mb-1 flex items-center justify-between"><span className="text-xs font-bold uppercase text-muted-foreground">Documents</span><Button size="sm" variant="ghost" onClick={() => fileRef.current?.click()}><Paperclip className="size-4" />Joindre</Button></div>
            <input ref={fileRef} type="file" multiple hidden onChange={async (e) => { const fs = Array.from(e.target.files ?? []); e.target.value = ""; for (const f of fs) await addAttachment("task", task.id, f); }} />
            {atts.map((a) => (
              <div key={a.id} className="flex items-center justify-between gap-2 py-1 text-xs">
                <span className="truncate">{a.name} · {fmtSize(a.size)}</span>
                <span className="flex gap-1"><button type="button" aria-label={`Ouvrir ${a.name}`} onClick={() => openBlob(a.blob, a.name)}><ExternalLink className="size-3.5" /></button><button type="button" aria-label={`Supprimer ${a.name}`} onClick={() => db.attachments.delete(a.id)}><X className="size-3.5" /></button></span>
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={onEdit}><Pencil className="size-4" />Modifier</Button>
            <Button size="sm" variant="outline" onClick={async () => { if (window.confirm(`Supprimer « ${task.title} » ?`)) { await deleteTask(task.id); toast.success("Travail supprimé"); } }}><Trash2 className="size-4" />Supprimer</Button>
          </div>
        </div>
      )}
    </div>
  );
}
