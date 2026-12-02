// @vitest-environment node
import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { db, newChapter, newSubject, stamp } from "@/lib/db";
import { applyRestore, buildZip, collectData, readBackupFile } from "@/lib/backup";
import { convertLegacy } from "@/lib/legacy";

const legacy = {
  app: "Campus Companion",
  version: 1,
  state: {
    profile: { name: "Daniella" },
    subjects: [{ id: "s1", name: "Anatomie", teacher: "Pr X" }],
    chapters: [{ id: "c1", subjectId: "s1", title: "Membre sup", content: "Ligne 1\n\nLigne 2", status: "understood", mastery: 3, nextReview: "2026-01-12", lastReview: "2026-01-05", reviewStep: 2, difficulty: 3 }],
    tasks: [{ id: "t1", title: "Rapport", type: "TP", subject: "Anatomie", due: "2026-02-01", status: "done" }],
    events: [{ id: "e1", title: "Partiel", type: "Examen", date: "2026-02-10", time: "09:00" }],
    sessions: [{ id: "r1", chapterId: "c1", chapterTitle: "Membre sup", date: "2026-01-05", rating: "Bonne restitution", duration: 20, next: "2026-01-12" }],
    documents: [{ id: "d1", title: "Atlas", type: "Livre", subject: "Anatomie" }],
    settings: { intervals: [1, 2, 5], dailyTarget: 4 },
  },
};

beforeEach(async () => {
  await db.delete();
  await db.open();
});

describe("migration depuis la sauvegarde JSON v1", () => {
  it("reprend matières, chapitres, progression de révision, travaux, événements et historique", () => {
    const c = convertLegacy(legacy.state);
    expect(c.subjects[0]!.name).toBe("Anatomie");
    const ch = c.chapters[0]!;
    expect(ch.id).toBe("c1");
    expect(ch.nextReview).toBe("2026-01-12");
    expect(ch.reviewStep).toBe(2);
    expect(ch.content).toContain("<p>Ligne 1</p>");
    expect(c.tasks[0]!.subjectId).toBe("s1");
    expect(c.tasks[0]!.type).toBe("Travaux pratiques");
    expect(c.events[0]!.startTime).toBe("09:00");
    expect(c.revisionHistory[0]!.rating).toBe(3);
  });
  it("restaure une sauvegarde v1 depuis un fichier", async () => {
    const f = new File([JSON.stringify(legacy)], "old.json", { type: "application/json" });
    const p = await readBackupFile(f);
    expect(p.kind).toBe("legacy");
    await applyRestore(p, "merge");
    expect(await db.chapters.count()).toBe(1);
    expect(await db.revisionHistory.count()).toBe(1);
  });
});

describe("sauvegarde et restauration", () => {
  it("export ZIP puis restauration en remplacement : données et pièces jointes retrouvées, sauvegarde de sécurité créée", async () => {
    const s = newSubject({ name: "Physio" });
    await db.subjects.add(s);
    await db.chapters.add(newChapter(s.id, { title: "Cœur", content: "<p>contenu</p>" }));
    await db.attachments.add(stamp({ ownerType: "chapter" as const, ownerId: "x", name: "a.txt", mime: "text/plain", size: 5, blob: new Blob(["hello"]) }));
    const zip = await buildZip();
    await db.chapters.clear();
    await db.attachments.clear();
    await db.subjects.add(newSubject({ name: "À écraser" }));
    const p = await readBackupFile(new File([zip], "b.zip", { type: "application/zip" }));
    expect(p.counts["Chapitres"]).toBe(1);
    expect(p.counts["Pièces jointes"]).toBe(1);
    await applyRestore(p, "replace");
    expect((await db.subjects.toArray()).map((x) => x.name)).toEqual(["Physio"]);
    expect(await db.attachments.count()).toBe(1);
    expect(await db.backups.count()).toBe(1);
  });
  it("refuse un fichier au mauvais format sans toucher aux données", async () => {
    await db.subjects.add(newSubject({ name: "Gardée" }));
    await expect(readBackupFile(new File(["{\"foo\":1}"], "x.json"))).rejects.toThrow(/Format non reconnu/);
    expect(await db.subjects.count()).toBe(1);
  });
  it("refuse une version future", async () => {
    const d = { ...(await collectData()), version: 99 };
    await expect(readBackupFile(new File([JSON.stringify(d)], "x.json"))).rejects.toThrow(/Version 99/);
  });
  it("exporte un JSON contrôlable et reconnaît la version courante", async () => {
    await db.subjects.add(newSubject({ name: "Pharmacologie" }));
    const exported = await collectData();
    const preview = await readBackupFile(new File([JSON.stringify(exported)], "campus.json", { type: "application/json" }));

    expect(exported.version).toBe(3);
    expect(preview.kind).toBe("current");
    expect(preview.version).toBe(3);
    expect(preview.counts["Matières"]).toBe(1);
  });
  it("migre les champs d'examen d'une sauvegarde v2 à la restauration", async () => {
    const exported = await collectData();
    const legacyExam = {
      id: "exam-v2",
      eventId: "event-v2",
      subjectId: "subject-v2",
      date: "2026-06-10",
      chapterIds: ["chapter-v2"],
      createdAt: "2026-01-01",
      updatedAt: "2026-01-01",
    };
    const v2 = {
      ...exported,
      version: 2,
      tables: {
        ...exported.tables,
        events: [{ id: "event-v2", title: "Examen de biologie" }],
        exams: [legacyExam],
        grades: [{ id: "grade-v2", subjectId: "subject-v2", label: "Partiel", score: 12, outOf: 20, coefficient: 1, date: "2026-06-10" }],
      },
    };
    const preview = await readBackupFile(new File([JSON.stringify(v2)], "ancienne.json", { type: "application/json" }));

    await applyRestore(preview, "merge");

    expect(await db.exams.get("exam-v2")).toMatchObject({
      title: "Examen de biologie",
      coefficient: 1,
      notes: "",
      chapterIds: ["chapter-v2"],
    });
    expect((await db.grades.get("grade-v2"))?.examId).toBe("");
  });
  it("garde les données en place si la restauration échoue dans la transaction", async () => {
    const kept = newSubject({ name: "À garder" });
    await db.subjects.add(kept);
    const exported = await collectData();
    const malformed = {
      ...exported,
      tables: { ...exported.tables, subjects: [{ name: "Ligne sans identifiant" }] },
    };
    const preview = await readBackupFile(new File([JSON.stringify(malformed)], "invalide.json", { type: "application/json" }));

    await expect(applyRestore(preview, "replace")).rejects.toThrow();

    expect((await db.subjects.toArray()).map((subject) => subject.name)).toEqual(["À garder"]);
    expect(await db.backups.count()).toBe(1);
  });
});
