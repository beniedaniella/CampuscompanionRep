/** Pure grade calculations (French /20 scale). */
export interface GradeInput {
  subjectId: string;
  score: number;
  outOf: number;
  coefficient: number;
}

/** Converts a score to /20; returns null when the grade is unusable. */
export function toTwenty(g: Pick<GradeInput, "score" | "outOf">): number | null {
  if (!Number.isFinite(g.score) || !Number.isFinite(g.outOf) || g.outOf <= 0 || g.score < 0) return null;
  return (g.score / g.outOf) * 20;
}

/** Weighted average /20 (by coefficient), rounded to 2 decimals; null when nothing counts. */
export function weightedAverage(grades: GradeInput[]): number | null {
  let sum = 0;
  let w = 0;
  for (const g of grades) {
    const v = toTwenty(g);
    if (v === null || !(g.coefficient > 0)) continue;
    sum += v * g.coefficient;
    w += g.coefficient;
  }
  return w > 0 ? Math.round((sum / w) * 100) / 100 : null;
}

/** Weighted average per subject. */
export function averagesBySubject(grades: GradeInput[]): Map<string, number> {
  const groups = new Map<string, GradeInput[]>();
  for (const g of grades) groups.set(g.subjectId, [...(groups.get(g.subjectId) ?? []), g]);
  const out = new Map<string, number>();
  for (const [k, list] of groups) {
    const a = weightedAverage(list);
    if (a !== null) out.set(k, a);
  }
  return out;
}
