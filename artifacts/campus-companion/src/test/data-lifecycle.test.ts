// @vitest-environment node
import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { db, newChapter, newSubject, stamp } from "@/lib/db";
import { recordReview, reschedule, saveChapterContent } from "@/lib/actions";
import { saveSettings, getSettings } from "@/lib/settings";
import { today } from "@/lib/dates";

beforeEach(async () => {
  await db.delete();
  await db.open();
});

afterEach(() => db.close());

describe("données locales et révisions", () => {
  it("crée une matière et un chapitre dans IndexedDB", async () => {
    const subject = newSubject({ name: "Anatomie", code: "ANA-1" });
    await db.subjects.add(subject);
    const chapter = newChapter(subject.id, { title: "Le cœur" });
    await db.chapters.add(chapter);

    expect((await db.subjects.get(subject.id))?.name).toBe("Anatomie");
    expect((await db.chapters.get(chapter.id))?.subjectId).toBe(subject.id);
  });

  it("enregistre automatiquement le contenu HTML et le texte recherché", async () => {
    const chapter = newChapter("subject-1", { title: "Notes", status: "non" });
    await db.chapters.add(chapter);

    await saveChapterContent(chapter.id, "<p>Cellule et membrane</p>", "Cellule et membrane");
    db.close();
    await db.open();

    const saved = await db.chapters.get(chapter.id);
    expect(saved?.content).toBe("<p>Cellule et membrane</p>");
    expect(saved?.contentText).toBe("Cellule et membrane");
    expect(saved?.status).toBe("progress");
  });

  it("conserve l'historique après une modification manuelle de date", async () => {
    const chapter = newChapter("subject-1", { title: "Révision", nextReview: "2026-02-10", status: "review" });
    await db.chapters.add(chapter);
    await db.revisionHistory.add(stamp({
      chapterId: chapter.id,
      chapterTitle: chapter.title,
      subjectId: chapter.subjectId,
      date: "2026-02-01",
      duration: 20,
      rating: 3,
      difficulties: "",
      notes: "",
      previousNext: "2026-02-05",
      nextReview: "2026-02-10",
      intervalDays: 5,
    }));

    await reschedule(chapter.id, "2026-02-14", "Conflit d'examen");

    expect((await db.chapters.get(chapter.id))?.nextReview).toBe("2026-02-14");
    expect(await db.revisionSchedules.where("chapterId").equals(chapter.id).count()).toBe(1);
    expect(await db.revisionHistory.where("chapterId").equals(chapter.id).count()).toBe(1);
  });

  it("ajoute une séance à l'historique au lieu de remplacer les anciennes", async () => {
    const chapter = newChapter("subject-1", { title: "Révision", status: "review", nextReview: today() });
    await db.chapters.add(chapter);

    await recordReview(chapter.id, { rating: 3, duration: 25, difficulties: "", notes: "" });

    const history = await db.revisionHistory.where("chapterId").equals(chapter.id).toArray();
    expect(history).toHaveLength(1);
    expect(history[0]?.chapterTitle).toBe("Révision");
    expect((await db.chapters.get(chapter.id))?.nextReview).toBeTruthy();
  });

  it("conserve le thème choisi après fermeture et réouverture de la base", async () => {
    await saveSettings({ theme: "lavender", dark: true });
    db.close();
    await db.open();

    const settings = await getSettings();
    expect(settings.theme).toBe("lavender");
    expect(settings.dark).toBe(true);
  });
});
