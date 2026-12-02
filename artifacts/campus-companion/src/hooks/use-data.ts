import { useLiveQuery } from "dexie-react-hooks";
import { db, type Chapter, type Subject, type CalendarEvent, type Task } from "@/lib/db";

export const useSubjects = () => useLiveQuery(() => db.subjects.orderBy("name").toArray(), [], [] as Subject[]) ?? [];
export const useChapters = () => useLiveQuery(() => db.chapters.toArray(), [], [] as Chapter[]) ?? [];
export const useEvents = () => useLiveQuery(() => db.events.toArray(), [], [] as CalendarEvent[]) ?? [];
export const useTasks = () => useLiveQuery(() => db.tasks.toArray(), [], [] as Task[]) ?? [];
export function useSubjectMap() {
  const subjects = useSubjects();
  return new Map(subjects.map((s) => [s.id, s]));
}
/** Earliest upcoming exam date per subject (events of type Examen / Interrogation). */
export function examMap(events: CalendarEvent[], fromDate: string) {
  const m = new Map<string, string>();
  for (const e of events) {
    if ((e.type === "Examen" || e.type === "Interrogation") && e.subjectId && e.status !== "cancelled" && e.date >= fromDate) {
      const cur = m.get(e.subjectId);
      if (!cur || e.date < cur) m.set(e.subjectId, e.date);
    }
  }
  return m;
}
