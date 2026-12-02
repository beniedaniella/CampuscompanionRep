import type { CalendarEvent } from "./db";
import { addDays, addMonths, daysBetween } from "./dates";

export interface Occurrence {
  event: CalendarEvent;
  date: string;
  cancelled: boolean;
}
/** Expands recurring events into concrete occurrences between from and to (inclusive). */
export function expandOccurrences(events: CalendarEvent[], from: string, to: string): Occurrence[] {
  const out: Occurrence[] = [];
  const replaced = new Set(events.flatMap((e) => (e.replaces ? [`${e.replaces.seriesId}|${e.replaces.date}`] : [])));
  for (const e of events) {
    if (!e.date) continue;
    const until = e.recurrenceUntil && e.recurrenceUntil < to ? e.recurrenceUntil : to;
    const push = (d: string) => {
      if (replaced.has(`${e.id}|${d}`)) return;
      if (d >= from && d <= to) out.push({ event: e, date: d, cancelled: e.status === "cancelled" || e.cancelledDates.includes(d) });
    };
    if (e.recurrence === "none") {
      push(e.date);
      continue;
    }
    let d = e.date;
    if (e.recurrence === "daily" && d < from) d = from > until ? d : addDays(e.date, Math.max(0, daysBetween(e.date, from)));
    if (e.recurrence === "weekly" && d < from) d = addDays(e.date, Math.floor(Math.max(0, daysBetween(e.date, from)) / 7) * 7);
    let guard = 0;
    let n = 0;
    while (d <= until && guard++ < 800) {
      push(d);
      if (e.recurrence === "daily") d = addDays(d, 1);
      else if (e.recurrence === "weekly") d = addDays(d, 7);
      else d = addMonths(e.date, ++n);
    }
  }
  return out.sort((a, b) => (a.date + a.event.startTime).localeCompare(b.date + b.event.startTime));
}
