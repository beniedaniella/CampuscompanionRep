import Dexie, { type Table } from "dexie";

/** Every stored record carries a unique id and creation / modification timestamps. */
export interface Base {
  id: string;
  createdAt: string;
  updatedAt: string;
  demo?: boolean;
}

export type ChapterStatus = "non" | "progress" | "studied" | "review" | "understood" | "mastered";
export const CHAPTER_STATUSES: [ChapterStatus, string][] = [
  ["non", "Non commencé"],
  ["progress", "En cours d'étude"],
  ["studied", "Étudié"],
  ["review", "À réviser"],
  ["understood", "Compris"],
  ["mastered", "Maîtrisé"],
];
export const statusLabel = (s: string) => CHAPTER_STATUSES.find((x) => x[0] === s)?.[1] ?? s;

export interface AcademicYear extends Base {
  label: string;
  university: string;
  faculty: string;
  department: string;
  level: string;
}
export interface Semester extends Base {
  academicYearId: string;
  label: string;
  startDate: string;
  endDate: string;
}
export interface Subject extends Base {
  name: string;
  code: string;
  description: string;
  teacher: string;
  semesterId: string;
  level: string;
  hours: number | null;
  color: string;
}
export interface Chapter extends Base {
  subjectId: string;
  title: string;
  description: string;
  objectives: string;
  difficulty: number; // 1-4
  priority: number; // 1 basse - 3 haute
  status: ChapterStatus;
  firstStudiedAt: string;
  lastReviewAt: string;
  nextReview: string;
  mastery: number; // 0-5
  timeSpent: number; // minutes
  notes: string;
  questions: string;
  content: string; // HTML
  contentText: string; // plain text for search
  reviewStep: number;
  ease: number;
  repetitions: number;
  lapses: number;
  order: number;
}
export interface Subchapter extends Base {
  chapterId: string;
  title: string;
  content: string;
  order: number;
}
export type Recurrence = "none" | "daily" | "weekly" | "monthly";
export interface CalendarEvent extends Base {
  title: string;
  description: string;
  date: string;
  startTime: string;
  endTime: string;
  location: string;
  subjectId: string;
  teacher: string;
  type: string;
  color: string;
  recurrence: Recurrence;
  recurrenceUntil: string;
  reminders: number[]; // minutes before
  notes: string;
  status: "planned" | "modified" | "cancelled";
  cancelledDates: string[];
  /** Set on a one-off edit of a recurring event: the series occurrence it replaces. */
  replaces?: { seriesId: string; date: string };
}
export interface Exam extends Base {
  eventId: string;
  subjectId: string;
  date: string;
  chapterIds: string[];
  title: string;
  coefficient: number;
  notes: string;
}
export interface Grade extends Base {
  subjectId: string;
  examId?: string;
  label: string;
  date: string;
  score: number;
  outOf: number;
  coefficient: number;
  notes: string;
}
export type TaskStatus = "todo" | "progress" | "done";
export interface Task extends Base {
  title: string;
  description: string;
  subjectId: string;
  type: string;
  dueDate: string;
  priority: number;
  status: TaskStatus;
  estimatedMinutes: number;
  actualMinutes: number;
  notes: string;
  members: string;
}
export interface TaskStep extends Base {
  taskId: string;
  label: string;
  done: boolean;
  order: number;
}
export interface StudySession extends Base {
  chapterId: string;
  date: string;
  minutes: number;
  kind: "study" | "review";
  notes: string;
}
export interface RevisionHistory extends Base {
  chapterId: string;
  chapterTitle: string;
  subjectId: string;
  date: string;
  duration: number;
  rating: number;
  difficulties: string;
  notes: string;
  previousNext: string;
  nextReview: string;
  intervalDays: number;
}
/** Log of manual changes of a chapter's next review date (history is never overwritten). */
export interface RevisionSchedule extends Base {
  chapterId: string;
  from: string;
  to: string;
  reason: string;
}
export interface Flashcard extends Base {
  chapterId: string;
  question: string;
  answer: string;
}
export interface Question extends Base {
  chapterId: string;
  text: string;
  resolved: boolean;
}
export interface DocumentItem extends Base {
  title: string;
  author: string;
  type: string;
  subjectId: string;
  chapterId: string;
  year: string;
  source: string;
  keywords: string;
  description: string;
  favorite: boolean;
  url: string;
  attachmentId: string;
}
export interface Attachment extends Base {
  ownerType: "chapter" | "document" | "task";
  ownerId: string;
  name: string;
  mime: string;
  size: number;
  blob: Blob;
}
export interface NotificationLog extends Base {
  key: string;
  firedAt: string;
}
export interface BackupRecord extends Base {
  label: string;
  reason: string;
  size: number;
  json: string;
}
export interface SettingRow {
  key: string;
  value: unknown;
}
export interface FavoriteMethod {
  id: string; // method id
  createdAt: string;
}

export class CampusDB extends Dexie {
  academicYears!: Table<AcademicYear, string>;
  semesters!: Table<Semester, string>;
  subjects!: Table<Subject, string>;
  chapters!: Table<Chapter, string>;
  subchapters!: Table<Subchapter, string>;
  events!: Table<CalendarEvent, string>;
  exams!: Table<Exam, string>;
  grades!: Table<Grade, string>;
  tasks!: Table<Task, string>;
  taskSteps!: Table<TaskStep, string>;
  studySessions!: Table<StudySession, string>;
  revisionHistory!: Table<RevisionHistory, string>;
  revisionSchedules!: Table<RevisionSchedule, string>;
  flashcards!: Table<Flashcard, string>;
  questions!: Table<Question, string>;
  documents!: Table<DocumentItem, string>;
  attachments!: Table<Attachment, string>;
  notifications!: Table<NotificationLog, string>;
  backups!: Table<BackupRecord, string>;
  settings!: Table<SettingRow, string>;
  learningMethods!: Table<FavoriteMethod, string>;

  constructor(name = "campus-companion-v2") {
    super(name);
    this.version(1).stores({
      academicYears: "id",
      semesters: "id, academicYearId",
      subjects: "id, semesterId, name",
      chapters: "id, subjectId, status, nextReview, updatedAt",
      subchapters: "id, chapterId",
      events: "id, date, subjectId, type",
      exams: "id, eventId, subjectId, date",
      tasks: "id, status, dueDate, subjectId",
      taskSteps: "id, taskId",
      studySessions: "id, chapterId, date",
      revisionHistory: "id, chapterId, date",
      revisionSchedules: "id, chapterId",
      flashcards: "id, chapterId",
      questions: "id, chapterId",
      documents: "id, subjectId, chapterId, type, favorite",
      attachments: "id, ownerType, ownerId",
      notifications: "id, key",
      backups: "id, createdAt",
      settings: "key",
      learningMethods: "id",
    });
    this.version(2).stores({ grades: "id, subjectId, date" });
    this.version(3)
      .stores({
        exams: "id, eventId, subjectId, date, title",
        grades: "id, subjectId, date, examId",
      })
      .upgrade(async (tx) => {
        const [events, exams] = await Promise.all([
          tx.table("events").toArray(),
          tx.table("exams").toArray(),
        ]);
        const eventTitles = new Map(
          events.map((event: { id: string; title: string }) => [event.id, event.title]),
        );
        await tx.table("exams").toCollection().modify((exam: Partial<Exam>) => {
          exam.title = exam.title?.trim() || eventTitles.get(exam.eventId ?? "") || "Examen";
          exam.coefficient = Number.isFinite(exam.coefficient) && (exam.coefficient ?? 0) > 0 ? exam.coefficient! : 1;
          exam.notes = typeof exam.notes === "string" ? exam.notes : "";
          exam.chapterIds = Array.isArray(exam.chapterIds) ? exam.chapterIds : [];
        });
        await tx.table("grades").toCollection().modify((grade: Partial<Grade>) => {
          if (typeof grade.examId !== "string") grade.examId = "";
        });
      });
  }
}

export const db = new CampusDB();

/** Data tables included in backups (order = restore dependency order). */
export const DATA_TABLES = [
  "academicYears",
  "semesters",
  "subjects",
  "chapters",
  "subchapters",
  "events",
  "exams",
  "grades",
  "tasks",
  "taskSteps",
  "studySessions",
  "revisionHistory",
  "revisionSchedules",
  "flashcards",
  "questions",
  "documents",
  "learningMethods",
  "settings",
] as const;
export type DataTable = (typeof DATA_TABLES)[number];

export const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
export const nowIso = () => new Date().toISOString();
export function stamp<T extends object>(data: T): T & Base {
  const n = nowIso();
  return { id: uid(), createdAt: n, updatedAt: n, ...data } as T & Base;
}
export const touch = <T extends object>(data: T) => ({ ...data, updatedAt: nowIso() });

export function newChapter(subjectId: string, partial: Partial<Chapter> = {}): Chapter {
  return stamp({
    subjectId,
    title: "",
    description: "",
    objectives: "",
    difficulty: 2,
    priority: 2,
    status: "non" as ChapterStatus,
    firstStudiedAt: "",
    lastReviewAt: "",
    nextReview: "",
    mastery: 0,
    timeSpent: 0,
    notes: "",
    questions: "",
    content: "",
    contentText: "",
    reviewStep: 0,
    ease: 2.5,
    repetitions: 0,
    lapses: 0,
    order: Date.now(),
    ...partial,
  });
}
export function newSubject(partial: Partial<Subject> = {}): Subject {
  return stamp({
    name: "",
    code: "",
    description: "",
    teacher: "",
    semesterId: "",
    level: "",
    hours: null,
    color: "#829BD0",
    ...partial,
  });
}
export function newEvent(partial: Partial<CalendarEvent> = {}): CalendarEvent {
  return stamp({
    title: "",
    description: "",
    date: "",
    startTime: "",
    endTime: "",
    location: "",
    subjectId: "",
    teacher: "",
    type: "Cours magistral",
    color: "#829BD0",
    recurrence: "none" as Recurrence,
    recurrenceUntil: "",
    reminders: [],
    notes: "",
    status: "planned" as const,
    cancelledDates: [],
    ...partial,
  });
}
export function newExam(partial: Partial<Exam> = {}): Exam {
  return stamp({
    eventId: "",
    subjectId: "",
    date: "",
    chapterIds: [],
    title: "",
    coefficient: 1,
    notes: "",
    ...partial,
  });
}
export function newTask(partial: Partial<Task> = {}): Task {
  return stamp({
    title: "",
    description: "",
    subjectId: "",
    type: "Devoir",
    dueDate: "",
    priority: 2,
    status: "todo" as TaskStatus,
    estimatedMinutes: 0,
    actualMinutes: 0,
    notes: "",
    members: "",
    ...partial,
  });
}
export function newDocument(partial: Partial<DocumentItem> = {}): DocumentItem {
  return stamp({
    title: "",
    author: "",
    type: "PDF",
    subjectId: "",
    chapterId: "",
    year: "",
    source: "",
    keywords: "",
    description: "",
    favorite: false,
    url: "",
    attachmentId: "",
    ...partial,
  });
}

export const EVENT_TYPES = [
  "Cours magistral",
  "Travaux pratiques",
  "Stage",
  "Conférence",
  "Formation",
  "Examen",
  "Interrogation",
  "Rendez-vous universitaire",
  "Autre",
];
export const TASK_TYPES = [
  "Devoir",
  "Exposé",
  "Travaux pratiques",
  "Rapport",
  "Recherche",
  "Projet",
  "Travail de groupe",
  "Lecture obligatoire",
  "TFC / mémoire",
  "Autre",
];
export const DOC_TYPES = [
  "PDF",
  "DOCX",
  "XLSX",
  "PPTX",
  "Image",
  "Livre",
  "Article scientifique",
  "Note",
  "Document de cours",
  "Lien Internet",
  "Référence bibliographique",
  "Autre",
];
export const PALETTE = ["#243B70", "#829BD0", "#A99BCB", "#D9B382", "#E9A8C2", "#7EAE9B", "#E9CF85", "#F4B69C", "#8FC1E3"];
export const PRIORITY_LABEL = ["", "Basse", "Moyenne", "Haute"];
export const DIFFICULTY_LABEL = ["", "Faible", "Modérée", "Difficile", "Très difficile"];
