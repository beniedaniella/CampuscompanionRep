import { describe, expect, it } from "vitest";
import { METHODS, REF, recommend } from "@/data/methods";

describe("fiches de l'Académie", () => {
  it("fournit les rubriques pédagogiques et un niveau de preuve pour chaque méthode", () => {
    expect(METHODS.length).toBeGreaterThan(0);

    for (const method of METHODS) {
      expect(method.name.trim(), method.id).not.toBe("");
      expect(method.category, method.id).toBeTruthy();
      expect(["solide", "modérée", "contextuelle"]).toContain(method.evidence);
      expect(method.definition.trim(), method.id).not.toBe("");
      expect(method.objective.trim(), method.id).not.toBe("");
      expect(method.principle.trim(), method.id).not.toBe("");
      expect(method.details.trim(), method.id).not.toBe("");
      expect(method.steps.length, method.id).toBeGreaterThan(0);
      expect(method.example.trim(), method.id).not.toBe("");
      expect(method.medicalExample.trim(), method.id).not.toBe("");
      expect(method.advantages.length, method.id).toBeGreaterThan(0);
      expect(method.limits.length, method.id).toBeGreaterThan(0);
      expect(method.mistakes.length, method.id).toBeGreaterThan(0);
      expect(method.whenToUse.trim(), method.id).not.toBe("");
      expect(method.complementary.length, method.id).toBeGreaterThan(0);
      expect(method.exercise.trim(), method.id).not.toBe("");
      for (const reference of method.references) {
        expect(Object.values(REF), `${method.id}: référence non validée`).toContain(
          reference,
        );
      }
    }
  });

  it("recommande des méthodes à partir des quatre réponses de l'assistant", () => {
    const result = recommend({
      goal: "memoriser",
      content: "faits",
      struggle: "oubli",
      minutes: 20,
    });

    expect(result.length).toBeGreaterThan(0);
    expect(result[0]?.method.goals).toContain("memoriser");
  });
});
