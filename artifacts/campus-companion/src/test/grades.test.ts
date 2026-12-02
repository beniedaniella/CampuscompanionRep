import { describe, expect, it } from "vitest";
import { averagesBySubject, toTwenty, weightedAverage } from "@/lib/grades";

describe("grades", () => {
  it("converts any scale to /20", () => {
    expect(toTwenty({ score: 30, outOf: 40 })).toBe(15);
    expect(toTwenty({ score: 5, outOf: 0 })).toBeNull();
  });
  it("weights by coefficient", () => {
    expect(weightedAverage([
      { subjectId: "a", score: 10, outOf: 20, coefficient: 1 },
      { subjectId: "a", score: 16, outOf: 20, coefficient: 2 },
    ])).toBe(14);
  });
  it("ignores zero coefficients and returns null when empty", () => {
    expect(weightedAverage([{ subjectId: "a", score: 4, outOf: 20, coefficient: 0 }])).toBeNull();
  });
  it("averages per subject", () => {
    const m = averagesBySubject([
      { subjectId: "a", score: 12, outOf: 20, coefficient: 1 },
      { subjectId: "b", score: 8, outOf: 10, coefficient: 1 },
    ]);
    expect(m.get("a")).toBe(12);
    expect(m.get("b")).toBe(16);
  });
});
