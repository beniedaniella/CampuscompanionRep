import { db, stamp, touch, type Chapter } from "./db";
import { computeNext } from "./srs";
import { getSettings } from "./settings";
import { examMap } from "@/hooks/use-data";
import { today } from "./dates";

export async function recordReview(chapterId: string, input: { rating: number; duration: number; difficulties: string; notes: string }) {
  const c = await db.chapters.get(chapterId);
  if (!c) throw new Error("Chapitre introuvable");
  const s = await getSettings();
  const t = today();
  const exam = examMap(await db.events.toArray(), t).get(c.subjectId);
  const r = computeNext(c, input.rating, t, s.intervals, exam);
  await db.transaction("rw", db.chapters, db.revisionHistory, db.studySessions, async () => {
    await db.revisionHistory.add(
      stamp({ chapterId: c.id, chapterTitle: c.title, subjectId: c.subjectId, date: t, duration: input.duration, rating: input.rating, difficulties: input.difficulties, notes: input.notes, previousNext: c.nextReview, nextReview: r.nextReview, intervalDays: r.intervalDays }),
    );
    if (input.duration > 0) await db.studySessions.add(stamp({ chapterId: c.id, date: t, minutes: input.duration, kind: "review" as const, notes: "" }));
    await db.chapters.put(
      touch({ ...c, reviewStep: r.reviewStep, ease: r.ease, repetitions: r.repetitions, lapses: r.lapses, nextReview: r.nextReview, lastReviewAt: t, mastery: r.mastery, status: r.status, firstStudiedAt: c.firstStudiedAt || t, timeSpent: c.timeSpent + input.duration }),
    );
  });
  return r;
}

/** Manual change of the next date: logged in revisionSchedules, history untouched. */
export async function reschedule(chapterId: string, to: string, reason = "Modification manuelle") {
  const c = await db.chapters.get(chapterId);
  if (!c) return;
  await db.transaction("rw", db.chapters, db.revisionSchedules, async () => {
    await db.revisionSchedules.add(stamp({ chapterId, from: c.nextReview, to, reason }));
    await db.chapters.put(touch({ ...c, nextReview: to, status: c.status === "non" ? "studied" : c.status }));
  });
}

/** Marks a chapter as studied for the first time and schedules its first review (day 1). */
export async function markStudied(c: Chapter, minutes: number) {
  const s = await getSettings();
  const t = today();
  const first = s.intervals[0] ?? 1;
  const d = new Date(t + "T12:00:00");
  d.setDate(d.getDate() + first);
  const next = c.nextReview || d.toISOString().slice(0, 10);
  await db.transaction("rw", db.chapters, db.studySessions, async () => {
    if (minutes > 0) await db.studySessions.add(stamp({ chapterId: c.id, date: t, minutes, kind: "study" as const, notes: "" }));
    await db.chapters.put(touch({ ...c, status: c.status === "non" || c.status === "progress" ? "studied" : c.status, firstStudiedAt: c.firstStudiedAt || t, nextReview: next, timeSpent: c.timeSpent + minutes }));
  });
}

/** Persist the Tiptap editor's debounced HTML and searchable plain text together. */
export async function saveChapterContent(chapterId: string, content: string, contentText: string) {
  const current = await db.chapters.get(chapterId);
  if (!current) throw new Error("Chapitre supprimé");
  await db.chapters.put(touch({
    ...current,
    content,
    contentText,
    status: current.status === "non" && contentText.trim() ? "progress" : current.status,
  }));
}

export async function logStudy(c: Chapter, minutes: number, notes = "") {
  const t = today();
  await db.transaction("rw", db.chapters, db.studySessions, async () => {
    await db.studySessions.add(stamp({ chapterId: c.id, date: t, minutes, kind: "study" as const, notes }));
    await db.chapters.put(touch({ ...c, status: c.status === "non" ? "progress" : c.status, firstStudiedAt: c.firstStudiedAt || t, timeSpent: c.timeSpent + minutes }));
  });
}

export async function deleteChapter(id: string) {
  await db.transaction("rw", [db.chapters, db.subchapters, db.flashcards, db.questions, db.attachments, db.revisionSchedules, db.documents], async () => {
    await db.chapters.delete(id);
    await db.subchapters.where("chapterId").equals(id).delete();
    await db.flashcards.where("chapterId").equals(id).delete();
    await db.questions.where("chapterId").equals(id).delete();
    await db.revisionSchedules.where("chapterId").equals(id).delete();
    await db.attachments.where("ownerId").equals(id).delete();
    await db.documents.where("chapterId").equals(id).modify({ chapterId: "" });
    // revision history is kept on purpose (chapterTitle is stored in each record)
  });
}
export async function deleteSubject(id: string) {
  const chapters = await db.chapters.where("subjectId").equals(id).primaryKeys();
  for (const c of chapters) await deleteChapter(c);
  await db.transaction("rw", db.subjects, db.events, db.tasks, db.documents, async () => {
    await db.subjects.delete(id);
    await db.events.where("subjectId").equals(id).modify({ subjectId: "" });
    await db.tasks.where("subjectId").equals(id).modify({ subjectId: "" });
    await db.documents.where("subjectId").equals(id).modify({ subjectId: "" });
  });
}
export async function deleteTask(id: string) {
  await db.transaction("rw", db.tasks, db.taskSteps, db.attachments, async () => {
    await db.tasks.delete(id);
    await db.taskSteps.where("taskId").equals(id).delete();
    await db.attachments.where("ownerId").equals(id).delete();
  });
}
export async function deleteDocument(id: string) {
  const d = await db.documents.get(id);
  await db.transaction("rw", db.documents, db.attachments, async () => {
    await db.documents.delete(id);
    if (d?.attachmentId) await db.attachments.delete(d.attachmentId);
  });
}
export async function addAttachment(ownerType: "chapter" | "document" | "task", ownerId: string, file: File) {
  const a = stamp({ ownerType, ownerId, name: file.name, mime: file.type || "application/octet-stream", size: file.size, blob: file as Blob });
  await db.attachments.add(a);
  return a;
}
export function openBlob(blob: Blob, name: string, download = false) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  if (download) a.download = name;
  else a.target = "_blank";
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
export const fmtSize = (n: number) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} Mo` : `${Math.max(1, Math.round(n / 1024))} Ko`);
