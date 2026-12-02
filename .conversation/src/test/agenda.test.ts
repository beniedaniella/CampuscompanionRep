import { describe, expect, it } from "vitest";
import { expandOccurrences } from "@/lib/agenda";
import { newEvent } from "@/lib/db";

describe("one-off edit of a recurring event", () => {
  it("replaces only that occurrence and keeps the rest of the series", () => {
    const series = newEvent({ title: "CM", date: "2026-01-05", recurrence: "weekly", recurrenceUntil: "2026-01-26" });
    const oneOff = newEvent({ title: "CM (salle B)", date: "2026-01-13", replaces: { seriesId: series.id, date: "2026-01-12" } });
    const occ = expandOccurrences([series, oneOff], "2026-01-01", "2026-01-31");
    expect(occ.map((o) => `${o.date} ${o.event.title}`)).toEqual([
      "2026-01-05 CM",
      "2026-01-13 CM (salle B)",
      "2026-01-19 CM",
      "2026-01-26 CM",
    ]);
  });
});
