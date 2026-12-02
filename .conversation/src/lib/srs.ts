import { addDays, daysBetween } from "./dates";
import type { Chapter, ChapterStatus } from "./db";

export const RATINGS = [
  { value: 0, label: "Échec ou oubli important", short: "Oubli" },
  { value: 1, label: "Difficulté importante", short: "Difficile" },
  { value: 2, label: "Réponse partiellement correcte", short: "Partielle" },
  { value: 3, label: "Bonne restitution", short: "Bonne" },
  { value: 4, label: "Maîtrise excellente", short: "Excellente" },
] as const;

export interface SrsState {
  reviewStep: number;
  ease: number;
  repetitions: number;
  lapses: number;
  nextReview: string;
  lastReviewAt: string;
  difficulty: number;
}
export interface SrsResult {
  reviewStep: number;
  ease: number;
  repetitions: number;
  lapses: number;
  intervalDays: number;
  nextReview: string;
  mastery: number;
  status: ChapterStatus;
}

/**
 * Adaptive spaced repetition, extending the v1 logic (step index into configurable base intervals):
 * - rating 0-1 resets to the first step (chapter comes back fast) and lowers ease;
 * - rating 2 keeps the current step and shortens it;
 * - rating 3 advances one step, rating 4 two steps;
 * - beyond the base list, interval = last interval × ease (longer intervals by results);
 * - harder chapters get shorter intervals; an exam before the computed date caps it to the day before.
 */
export function computeNext(
  c: SrsState,
  rating: number,
  reviewDate: string,
  intervals: number[],
  examDate?: string,
): SrsResult {
  const base = intervals.length ? intervals : [1, 3, 7, 14, 30];
  const r = Math.max(0, Math.min(4, Math.round(rating)));
  let ease = c.ease || 2.5;
  ease += [-0.3, -0.15, -0.05, 0, 0.1][r] ?? 0;
  ease = Math.max(1.3, Math.min(3, ease));
  let step = c.reviewStep || 0;
  let reps = c.repetitions || 0;
  let lapses = c.lapses || 0;
  let interval: number;
  // previous effective interval (if the chapter had been scheduled)
  const prevInterval = c.lastReviewAt && c.nextReview ? Math.max(1, daysBetween(c.lastReviewAt, c.nextReview)) : 0;

  if (r <= 1) {
    step = 0;
    reps = 0;
    lapses += 1;
    interval = 1;
  } else if (r === 2) {
    reps += 1;
    interval = Math.max(1, Math.round((base[Math.min(step, base.length - 1)] ?? 1) * 0.7));
  } else {
    reps += 1;
    const jump = r === 4 ? 2 : 1;
    const target = step + jump;
    if (target < base.length) {
      step = target;
      interval = base[step] ?? 1;
    } else {
      step = base.length;
      const last = Math.max(prevInterval, base[base.length - 1] ?? 30);
      interval = Math.round(last * ease * (r === 4 ? 1.15 : 1));
    }
  }
  const diffFactor = [1, 1.1, 1, 0.9, 0.8][c.difficulty] ?? 1;
  interval = Math.max(1, Math.round(interval * (r >= 2 ? diffFactor : 1)));
  let next = addDays(reviewDate, interval);
  if (examDate && examDate > reviewDate && next >= examDate) {
    next = addDays(examDate, -1) > reviewDate ? addDays(examDate, -1) : addDays(reviewDate, 1);
    interval = daysBetween(reviewDate, next);
  }
  const mastery = r === 4 ? (reps >= 3 ? 5 : 4) : r === 3 ? 3 : r === 2 ? 2 : r;
  const status: ChapterStatus = r === 4 && reps >= 3 ? "mastered" : r >= 3 ? "understood" : "review";
  return { reviewStep: step, ease: Math.round(ease * 100) / 100, repetitions: reps, lapses, intervalDays: interval, nextReview: next, mastery, status };
}

export type QueueBucket = "overdue" | "today" | "exam" | "upcoming";
export interface QueueItem {
  chapter: Chapter;
  bucket: QueueBucket;
  overdueDays: number;
  examDate: string;
  score: number;
}

/** Revision queue: overdue → due today → urgent before a close exam (≤ 7 days) → upcoming. */
export function buildQueue(chapters: Chapter[], todayKey: string, examBySubject: Map<string, string>): QueueItem[] {
  const order: Record<QueueBucket, number> = { overdue: 0, today: 1, exam: 2, upcoming: 3 };
  const items: QueueItem[] = [];
  for (const c of chapters) {
    const exam = examBySubject.get(c.subjectId) ?? "";
    const examSoon = exam && exam >= todayKey && daysBetween(todayKey, exam) <= 7;
    let bucket: QueueBucket | null = null;
    let overdue = 0;
    if (c.nextReview && c.nextReview < todayKey) {
      bucket = "overdue";
      overdue = daysBetween(c.nextReview, todayKey);
    } else if (c.nextReview === todayKey) bucket = "today";
    else if (examSoon && c.status !== "non" && c.mastery < 5) bucket = "exam";
    else if (c.nextReview) bucket = "upcoming";
    if (!bucket) continue;
    const score = order[bucket] * 1000 - overdue * 5 - c.priority * 3 - (5 - c.mastery);
    items.push({ chapter: c, bucket, overdueDays: overdue, examDate: exam, score });
  }
  return items.sort((a, b) =>
    a.bucket === b.bucket && a.bucket === "upcoming"
      ? a.chapter.nextReview.localeCompare(b.chapter.nextReview)
      : a.score - b.score,
  );
}
