import { Link } from "@tanstack/react-router";
import { CalendarClock, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dot, Pill } from "./ui";
import type { QueueItem } from "@/lib/srs";
import type { Subject } from "@/lib/db";
import { PRIORITY_LABEL } from "@/lib/db";
import { fmtDate } from "@/lib/dates";

export function bucketPill(item: QueueItem) {
  if (item.bucket === "overdue") return <Pill tone="danger">En retard de {item.overdueDays} j</Pill>;
  if (item.bucket === "today") return <Pill tone="highlight">Aujourd'hui</Pill>;
  if (item.bucket === "exam") return <Pill tone="warn">Examen le {fmtDate(item.examDate, { day: "numeric", month: "short" })}</Pill>;
  return <Pill>{fmtDate(item.chapter.nextReview, { day: "numeric", month: "short" })}</Pill>;
}

export function QueueList({ items, subjects, onReview, onReschedule, compact }: { items: QueueItem[]; subjects: Map<string, Subject>; onReview: (id: string) => void; onReschedule?: (id: string) => void; compact?: boolean }) {
  return (
    <ul className="divide-y divide-border">
      {items.map((it) => {
        const s = subjects.get(it.chapter.subjectId);
        return (
          <li key={it.chapter.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3">
            <div className="min-w-0">
              <Link to="/chapitre/$chapterId" params={{ chapterId: it.chapter.id }} className="block truncate font-semibold hover:underline">
                {it.chapter.title}
              </Link>
              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                <Dot color={s?.color ?? "#999"} />
                <span className="truncate">{s?.name ?? "Matière supprimée"}</span>
                {bucketPill(it)}
                {!compact && (
                  <>
                    <Pill>Maîtrise {it.chapter.mastery}/5</Pill>
                    <Pill tone={it.chapter.priority === 3 ? "danger" : "muted"}>Priorité {PRIORITY_LABEL[it.chapter.priority]?.toLowerCase()}</Pill>
                    <span>Dernière : {it.chapter.lastReviewAt ? fmtDate(it.chapter.lastReviewAt, { day: "numeric", month: "short" }) : "jamais"}</span>
                  </>
                )}
              </div>
            </div>
            <div className="flex shrink-0 gap-1.5">
              {onReschedule && (
                <Button size="icon" variant="outline" aria-label={`Modifier la date de ${it.chapter.title}`} onClick={() => onReschedule(it.chapter.id)}>
                  <CalendarClock className="size-4" />
                </Button>
              )}
              <Button size="sm" onClick={() => onReview(it.chapter.id)} aria-label={`Réviser ${it.chapter.title}`}>
                <Play className="size-3.5" /> Réviser
              </Button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
