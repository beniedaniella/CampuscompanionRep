import { addDays, dateKey } from "./dates";
import { db, newChapter, newDocument, newEvent, newExam, newSubject, newTask, stamp, type ChapterStatus, type RevisionHistory } from "./db";
import { saveSettings, getSettings } from "./settings";

/** Shape of the v1 (HTML/JS) app state, stored in IndexedDB "campus-companion-db" / "state" / "main". */
export interface LegacyState {
  profile?: { name?: string; university?: string; faculty?: string; level?: string };
  subjects?: { id: string; name?: string; teacher?: string }[];
  chapters?: {
    id: string;
    subjectId?: string;
    title?: string;
    objectives?: string;
    content?: string;
    status?: string;
    mastery?: number | string;
    created?: string;
    nextReview?: string;
    lastReview?: string;
    reviewStep?: number;
    difficulty?: number | string;
  }[];
  tasks?: { id: string; title?: string; type?: string; subject?: string; due?: string; description?: string; status?: string }[];
  events?: { id: string; title?: string; type?: string; date?: string; time?: string; location?: string; notes?: string }[];
  sessions?: { id: string; chapterId?: string; chapterTitle?: string; date?: string; rating?: string; duration?: number; notes?: string; next?: string }[];
  documents?: { id: string; title?: string; type?: string; subject?: string; url?: string; fileName?: string }[];
  theme?: string;
  dark?: boolean;
  settings?: { intervals?: number[]; dailyTarget?: number };
}

export function isLegacyBackup(data: unknown): LegacyState | null {
  if (!data || typeof data !== "object") return null;
  const o = data as Record<string, unknown>;
  const s = (o["state"] && typeof o["state"] === "object" ? o["state"] : o) as Record<string, unknown>;
  if (Array.isArray(s["subjects"]) && Array.isArray(s["chapters"]) && !o["tables"]) return s as LegacyState;
  return null;
}

const RATING_TEXT = ["Oubli important", "Difficile", "Partielle", "Bonne restitution", "Maîtrise excellente"];
const VALID_STATUS: ChapterStatus[] = ["non", "progress", "studied", "review", "understood", "mastered"];
const esc = (s: string) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c] ?? c);
const textToHtml = (t: string) =>
  t
    .split(/\n{2,}/)
    .map((p) => `<p>${esc(p).replace(/\n/g, "<br>")}</p>`)
    .join("");

/** Converts a v1 state into current tables, preserving ids, dates and spaced-repetition progress. */
export function convertLegacy(s: LegacyState) {
  const subjectByName = new Map<string, string>();
  const subjects = (s.subjects ?? []).map((x, i) => {
    const sub = newSubject({ id: x.id, name: x.name || "Matière sans nom", teacher: x.teacher ?? "", color: ["#243B70", "#829BD0", "#A99BCB", "#D9B382", "#E9A8C2", "#7EAE9B"][i % 6] ?? "#829BD0" });
    subjectByName.set((x.name ?? "").toLowerCase(), x.id);
    return sub;
  });
  const chapters = (s.chapters ?? []).map((c) => {
    const status = (VALID_STATUS as string[]).includes(c.status ?? "") ? (c.status as ChapterStatus) : "non";
    const content = c.content ?? "";
    return newChapter(c.subjectId ?? "", {
      id: c.id,
      title: c.title || "Chapitre sans titre",
      objectives: c.objectives ?? "",
      content: content ? textToHtml(content) : "",
      contentText: content,
      status,
      mastery: Number(c.mastery) || 0,
      difficulty: Number(c.difficulty) || 2,
      nextReview: c.nextReview ?? "",
      lastReviewAt: c.lastReview ?? "",
      firstStudiedAt: c.lastReview || (status !== "non" ? (c.created ?? "") : ""),
      reviewStep: c.reviewStep ?? 0,
      createdAt: c.created ? new Date(c.created + "T12:00:00").toISOString() : new Date().toISOString(),
    });
  });
  const sessions: RevisionHistory[] = (s.sessions ?? []).map((x) => {
    const ch = chapters.find((c) => c.id === x.chapterId);
    const rating = Math.max(0, RATING_TEXT.indexOf(x.rating ?? ""));
    const date = x.date ?? dateKey(new Date());
    return stamp({
      id: x.id,
      chapterId: x.chapterId ?? "",
      chapterTitle: x.chapterTitle ?? ch?.title ?? "",
      subjectId: ch?.subjectId ?? "",
      date,
      duration: x.duration ?? 0,
      rating,
      difficulties: "",
      notes: x.notes ?? "",
      previousNext: "",
      nextReview: x.next ?? "",
      intervalDays: x.next ? Math.max(0, Math.round((new Date(x.next).getTime() - new Date(date).getTime()) / 86400000)) : 0,
    });
  });
  const tasks = (s.tasks ?? []).map((t) =>
    newTask({
      id: t.id,
      title: t.title || "Travail",
      type: t.type === "TP" ? "Travaux pratiques" : t.type === "Lecture" ? "Lecture obligatoire" : (t.type ?? "Devoir"),
      subjectId: subjectByName.get((t.subject ?? "").toLowerCase()) ?? "",
      notes: t.subject && !subjectByName.get(t.subject.toLowerCase()) ? `Matière : ${t.subject}` : "",
      dueDate: t.due ?? "",
      description: t.description ?? "",
      status: t.status === "done" ? "done" : "todo",
    }),
  );
  const typeMap: Record<string, string> = { Cours: "Cours magistral", TP: "Travaux pratiques" };
  const events = (s.events ?? []).map((e) =>
    newEvent({
      id: e.id,
      title: e.title || "Événement",
      type: typeMap[e.type ?? ""] ?? e.type ?? "Autre",
      date: e.date ?? dateKey(new Date()),
      startTime: e.time ?? "",
      location: e.location ?? "",
      notes: e.notes ?? "",
    }),
  );
  const exams = events
    .filter((event) => event.type === "Examen")
    .map((event) => newExam({
      eventId: event.id,
      subjectId: event.subjectId,
      title: event.title,
      date: event.date,
    }));
  const documents = (s.documents ?? []).map((d) =>
    newDocument({
      id: d.id,
      title: d.title || "Document",
      type: d.type === "Article" ? "Article scientifique" : d.type === "Lien" ? "Lien Internet" : d.type === "Cours" ? "Document de cours" : (d.type ?? "Autre"),
      subjectId: subjectByName.get((d.subject ?? "").toLowerCase()) ?? "",
      url: d.url ?? "",
      description: d.fileName ? `Fichier d'origine (non inclus dans la sauvegarde v1) : ${d.fileName}` : "",
    }),
  );
  return { subjects, chapters, revisionHistory: sessions, tasks, events, exams, documents, examCount: exams.length };
}

export async function importLegacy(s: LegacyState, mode: "merge" | "replace") {
  const conv = convertLegacy(s);
  await db.transaction("rw", [db.subjects, db.chapters, db.revisionHistory, db.tasks, db.events, db.exams, db.documents], async () => {
    if (mode === "replace") {
      await Promise.all([db.subjects.clear(), db.chapters.clear(), db.revisionHistory.clear(), db.tasks.clear(), db.events.clear(), db.exams.clear(), db.documents.clear()]);
    }
    await db.subjects.bulkPut(conv.subjects);
    await db.chapters.bulkPut(conv.chapters);
    await db.revisionHistory.bulkPut(conv.revisionHistory);
    await db.tasks.bulkPut(conv.tasks);
    await db.events.bulkPut(conv.events);
    await db.exams.bulkPut(conv.exams);
    await db.documents.bulkPut(conv.documents);
  });
  const cur = await getSettings();
  await saveSettings({
    profile: { ...cur.profile, name: s.profile?.name || cur.profile.name, university: s.profile?.university || cur.profile.university, faculty: s.profile?.faculty || cur.profile.faculty, level: s.profile?.level || cur.profile.level },
    theme: s.theme === "lavender" || s.theme === "kawaii" || s.theme === "soft" ? s.theme : cur.theme,
    dark: s.dark ?? cur.dark,
    intervals: s.settings?.intervals?.length ? s.settings.intervals : cur.intervals,
    dailyTarget: s.settings?.dailyTarget ?? cur.dailyTarget,
    legacyMigrated: true,
  });
  return conv;
}

/** Reads the v1 IndexedDB database if it exists on this origin (same browser, same site). */
export async function readLegacyIndexedDB(): Promise<LegacyState | null> {
  if (typeof indexedDB === "undefined") return null;
  try {
    if ("databases" in indexedDB) {
      const list = await indexedDB.databases();
      if (!list.some((d) => d.name === "campus-companion-db")) return null;
    }
  } catch {
    return null;
  }
  return new Promise((resolve) => {
    const req = indexedDB.open("campus-companion-db");
    req.onerror = () => resolve(null);
    req.onupgradeneeded = () => {
      req.transaction?.abort();
      resolve(null);
    };
    req.onsuccess = () => {
      const idb = req.result;
      if (!idb.objectStoreNames.contains("state")) return resolve(null);
      const g = idb.transaction("state").objectStore("state").get("main");
      g.onsuccess = () => resolve((g.result as LegacyState) ?? null);
      g.onerror = () => resolve(null);
    };
  });
}
export { addDays };
