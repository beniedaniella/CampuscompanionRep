import { comprehension } from "./comprehension";
import { memorisation } from "./memorisation";
import { revision } from "./revision";
import { exercices } from "./exercices";
import { organisation } from "./organisation";
import type { LearningMethod } from "./types";
export * from "./types";

export const METHODS: LearningMethod[] = [...comprehension, ...memorisation, ...revision, ...exercices, ...organisation];
export const CATEGORIES = ["Compréhension", "Mémorisation", "Révision", "Exercices", "Organisation"] as const;
export const methodById = (id: string) => METHODS.find((m) => m.id === id);
export const EVIDENCE_LABEL = {
  solide: "Preuves scientifiques solides",
  modérée: "Preuves modérées",
  contextuelle: "Efficacité dépendante du contexte",
} as const;

export interface AssistantAnswers {
  goal: LearningMethod["goals"][number];
  content: LearningMethod["contents"][number];
  struggle: LearningMethod["struggles"][number];
  minutes: number;
}
/** Scores each method against the assistant's four answers. */
export function recommend(a: AssistantAnswers, limit = 4) {
  const evidenceBonus = { solide: 2, modérée: 1, contextuelle: 0 };
  return METHODS.map((m) => {
    let score = 0;
    if (m.goals.includes(a.goal)) score += 5;
    if (m.contents.includes(a.content)) score += 3;
    if (m.struggles.includes(a.struggle)) score += 4;
    if (m.minMinutes <= a.minutes) score += 2;
    else score -= 3;
    score += evidenceBonus[m.evidence];
    return { method: m, score };
  })
    .filter((x) => x.score > 5)
    .sort((x, y) => y.score - x.score)
    .slice(0, limit);
}
