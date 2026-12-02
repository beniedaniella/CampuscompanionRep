// @vitest-environment node
import "fake-indexeddb/auto";
import Dexie from "dexie";
import { describe, expect, it } from "vitest";
import { CampusDB } from "@/lib/db";

describe("migration Dexie v3", () => {
  it("ajoute les métadonnées d'examen sans effacer les rendez-vous et les notes", async () => {
    const name = `campus-companion-migration-${Date.now()}`;
    const oldDb = new Dexie(name);
    oldDb.version(2).stores({
      events: "id, date, subjectId, type",
      exams: "id, eventId, subjectId, date",
      grades: "id, subjectId, date",
    });
    await oldDb.open();
    await oldDb.table("events").add({ id: "event-1", title: "Partiel d'anatomie", date: "2026-06-10", subjectId: "subject-1", type: "Examen" });
    await oldDb.table("exams").add({ id: "exam-1", eventId: "event-1", subjectId: "subject-1", date: "2026-06-10", chapterIds: ["chapter-1"], createdAt: "2026-01-01", updatedAt: "2026-01-01" });
    await oldDb.table("grades").add({ id: "grade-1", subjectId: "subject-1", date: "2026-06-10", label: "Partiel", score: 14, outOf: 20, coefficient: 2, notes: "", createdAt: "2026-01-01", updatedAt: "2026-01-01" });
    oldDb.close();

    const upgraded = new CampusDB(name);
    await upgraded.open();
    const exam = await upgraded.exams.get("exam-1");
    const grade = await upgraded.grades.get("grade-1");

    expect(exam).toMatchObject({
      eventId: "event-1",
      subjectId: "subject-1",
      title: "Partiel d'anatomie",
      coefficient: 1,
      notes: "",
      chapterIds: ["chapter-1"],
    });
    expect(grade).toMatchObject({ label: "Partiel", score: 14, examId: "" });
    expect((await upgraded.events.get("event-1"))?.title).toBe("Partiel d'anatomie");
    await upgraded.delete();
  });
});
