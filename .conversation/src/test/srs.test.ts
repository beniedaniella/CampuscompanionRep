import { describe, expect, it } from "vitest";
import { computeNext, buildQueue } from "@/lib/srs";
import { newChapter } from "@/lib/db";

const base = { reviewStep: 0, ease: 2.5, repetitions: 0, lapses: 0, nextReview: "", lastReviewAt: "", difficulty: 2 };
const I = [1, 3, 7, 14, 30];

describe("répétition espacée", () => {
  it("un échec fait revenir le chapitre le lendemain", () => {
    const r = computeNext({ ...base, reviewStep: 3 }, 0, "2026-01-10", I);
    expect(r.intervalDays).toBe(1);
    expect(r.nextReview).toBe("2026-01-11");
    expect(r.reviewStep).toBe(0);
    expect(r.status).toBe("review");
  });
  it("une bonne restitution avance d'une étape du calendrier (J1 → J3)", () => {
    const r = computeNext(base, 3, "2026-01-10", I);
    expect(r.intervalDays).toBe(3);
    expect(r.status).toBe("understood");
  });
  it("une maîtrise excellente espace davantage qu'une bonne restitution", () => {
    const good = computeNext(base, 3, "2026-01-10", I);
    const great = computeNext(base, 4, "2026-01-10", I);
    expect(great.intervalDays).toBeGreaterThan(good.intervalDays);
  });
  it("un chapitre mal maîtrisé revient plus vite qu'un chapitre bien restitué", () => {
    const partial = computeNext({ ...base, reviewStep: 2 }, 2, "2026-01-10", I);
    const good = computeNext({ ...base, reviewStep: 2 }, 3, "2026-01-10", I);
    expect(partial.intervalDays).toBeLessThan(good.intervalDays);
  });
  it("au-delà du calendrier initial, les intervalles s'allongent selon les résultats", () => {
    const r = computeNext({ ...base, reviewStep: 4, repetitions: 4, lastReviewAt: "2025-12-11", nextReview: "2026-01-10" }, 3, "2026-01-10", I);
    expect(r.intervalDays).toBeGreaterThan(30);
  });
  it("les intervalles ne sont pas identiques pour tous les chapitres : un chapitre très difficile est espacé moins", () => {
    const easy = computeNext({ ...base, reviewStep: 2, difficulty: 1 }, 3, "2026-01-10", I);
    const hard = computeNext({ ...base, reviewStep: 2, difficulty: 4 }, 3, "2026-01-10", I);
    expect(hard.intervalDays).toBeLessThan(easy.intervalDays);
  });
  it("un examen proche plafonne la prochaine révision à la veille de l'examen", () => {
    const r = computeNext({ ...base, reviewStep: 3 }, 4, "2026-01-10", I, "2026-01-15");
    expect(r.nextReview).toBe("2026-01-14");
  });
  it("maîtrisé seulement après plusieurs réussites (lu ≠ maîtrisé)", () => {
    expect(computeNext(base, 4, "2026-01-10", I).status).toBe("understood");
    expect(computeNext({ ...base, repetitions: 2 }, 4, "2026-01-10", I).status).toBe("mastered");
  });
});

describe("file de révisions", () => {
  it("ordonne : en retard, puis aujourd'hui, puis examen proche, puis à venir", () => {
    const late = newChapter("s1", { title: "late", nextReview: "2026-01-05", status: "review" });
    const tod = newChapter("s1", { title: "today", nextReview: "2026-01-10", status: "review" });
    const exam = newChapter("s2", { title: "exam", nextReview: "2026-01-20", status: "understood", mastery: 3 });
    const later = newChapter("s3", { title: "later", nextReview: "2026-01-25", status: "understood" });
    const fresh = newChapter("s3", { title: "new", status: "non" });
    const q = buildQueue([later, exam, fresh, tod, late], "2026-01-10", new Map([["s2", "2026-01-14"]]));
    expect(q.map((x) => x.chapter.title)).toEqual(["late", "today", "exam", "later"]);
    expect(q[0]!.overdueDays).toBe(5);
  });
});
