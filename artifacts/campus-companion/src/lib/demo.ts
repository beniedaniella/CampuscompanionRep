import { db, newChapter, newDocument, newEvent, newSubject, newTask, stamp, DATA_TABLES } from "./db";
import { addDays, today } from "./dates";

/** Optional demo data, every record flagged demo:true so it can be removed in one click. */
export async function loadDemo() {
  const t = today();
  const s1 = newSubject({ name: "Physiologie cardiovasculaire", code: "PHY201", teacher: "Exemple — Pr. Martin", level: "DFGSM2", color: "#E9A8C2", hours: 40, description: "Données de démonstration.", demo: true });
  const s2 = newSubject({ name: "Pharmacologie générale", code: "PHA210", teacher: "Exemple — Dr Leroy", level: "DFGSM2", color: "#829BD0", hours: 30, demo: true });
  const s3 = newSubject({ name: "Biochimie métabolique", code: "BCH205", teacher: "Exemple — Dr Nguyen", level: "DFGSM2", color: "#7EAE9B", demo: true });
  const ch = [
    newChapter(s1.id, { title: "Le cycle cardiaque", status: "review", mastery: 2, difficulty: 3, priority: 3, firstStudiedAt: addDays(t, -10), lastReviewAt: addDays(t, -4), nextReview: addDays(t, -2), reviewStep: 1, repetitions: 1, objectives: "Décrire les phases du cycle\nRelier pressions et bruits du cœur", content: "<h1>Le cycle cardiaque</h1><p>Contenu de démonstration : remplace-le par ton propre cours.</p><h2>Phases</h2><ol><li><p>Contraction isovolumique</p></li><li><p>Éjection</p></li><li><p>Relaxation isovolumique</p></li><li><p>Remplissage</p></li></ol><table><tbody><tr><th><p>Phase</p></th><th><p>Valves</p></th></tr><tr><td><p>Éjection</p></td><td><p>Sigmoïdes ouvertes</p></td></tr></tbody></table>", contentText: "Le cycle cardiaque Phases Contraction isovolumique Éjection Relaxation Remplissage", timeSpent: 75, demo: true }),
    newChapter(s1.id, { title: "Régulation de la pression artérielle", status: "understood", mastery: 3, difficulty: 3, firstStudiedAt: addDays(t, -14), lastReviewAt: addDays(t, -7), nextReview: t, reviewStep: 2, repetitions: 2, timeSpent: 90, demo: true }),
    newChapter(s1.id, { title: "Électrophysiologie cardiaque", status: "non", priority: 3, difficulty: 4, demo: true }),
    newChapter(s2.id, { title: "Pharmacocinétique : absorption et distribution", status: "studied", mastery: 1, firstStudiedAt: addDays(t, -1), nextReview: addDays(t, 2), timeSpent: 45, demo: true }),
    newChapter(s2.id, { title: "Récepteurs et pharmacodynamie", status: "non", demo: true }),
    newChapter(s3.id, { title: "Glycolyse", status: "mastered", mastery: 5, firstStudiedAt: addDays(t, -40), lastReviewAt: addDays(t, -5), nextReview: addDays(t, 25), reviewStep: 5, repetitions: 4, timeSpent: 120, demo: true }),
  ];
  const hist = [
    stamp({ chapterId: ch[0]!.id, chapterTitle: ch[0]!.title, subjectId: s1.id, date: addDays(t, -4), duration: 20, rating: 2, difficulties: "Bruits du cœur", notes: "", previousNext: "", nextReview: addDays(t, -2), intervalDays: 2, demo: true }),
    stamp({ chapterId: ch[1]!.id, chapterTitle: ch[1]!.title, subjectId: s1.id, date: addDays(t, -7), duration: 25, rating: 3, difficulties: "", notes: "", previousNext: "", nextReview: t, intervalDays: 7, demo: true }),
    stamp({ chapterId: ch[5]!.id, chapterTitle: ch[5]!.title, subjectId: s3.id, date: addDays(t, -5), duration: 15, rating: 4, difficulties: "", notes: "", previousNext: "", nextReview: addDays(t, 25), intervalDays: 30, demo: true }),
  ];
  const events = [
    newEvent({ title: "CM Physiologie", type: "Cours magistral", date: t, startTime: "08:30", endTime: "10:30", location: "Amphi A", subjectId: s1.id, color: "#E9A8C2", recurrence: "weekly", recurrenceUntil: addDays(t, 90), demo: true }),
    newEvent({ title: "TP Pharmacologie", type: "Travaux pratiques", date: addDays(t, 2), startTime: "14:00", endTime: "17:00", location: "Salle TP 3", subjectId: s2.id, color: "#829BD0", demo: true }),
    newEvent({ title: "Partiel de physiologie", type: "Examen", date: addDays(t, 6), startTime: "09:00", endTime: "11:00", subjectId: s1.id, color: "#D9B382", reminders: [1440], demo: true }),
  ];
  const tasks = [
    newTask({ title: "Exposé : insuffisance cardiaque", type: "Exposé", subjectId: s1.id, dueDate: addDays(t, 5), priority: 3, status: "progress", estimatedMinutes: 240, members: "Exemple A, Exemple B", demo: true }),
    newTask({ title: "Lecture obligatoire chapitre 3", type: "Lecture obligatoire", subjectId: s2.id, dueDate: addDays(t, -1), demo: true }),
  ];
  const steps = [
    stamp({ taskId: tasks[0]!.id, label: "Recherche bibliographique", done: true, order: 1, demo: true }),
    stamp({ taskId: tasks[0]!.id, label: "Plan détaillé", done: false, order: 2, demo: true }),
    stamp({ taskId: tasks[0]!.id, label: "Diaporama", done: false, order: 3, demo: true }),
  ];
  const docs = [newDocument({ title: "Exemple de lien : HAS — recommandations", type: "Lien Internet", url: "https://www.has-sante.fr", subjectId: s2.id, demo: true })];
  const cards = [stamp({ chapterId: ch[0]!.id, question: "Quelle phase suit la contraction isovolumique ?", answer: "L'éjection ventriculaire", demo: true })];
  await db.transaction("rw", [db.subjects, db.chapters, db.revisionHistory, db.events, db.tasks, db.taskSteps, db.documents, db.flashcards], async () => {
    await db.subjects.bulkAdd([s1, s2, s3]);
    await db.chapters.bulkAdd(ch);
    await db.revisionHistory.bulkAdd(hist);
    await db.events.bulkAdd(events);
    await db.tasks.bulkAdd(tasks);
    await db.taskSteps.bulkAdd(steps);
    await db.documents.bulkAdd(docs);
    await db.flashcards.bulkAdd(cards);
  });
}

export async function removeDemo() {
  let n = 0;
  for (const t of DATA_TABLES) {
    if (t === "settings" || t === "learningMethods") continue;
    n += await db.table(t).filter((r: { demo?: boolean }) => r.demo === true).delete();
  }
  return n;
}
export async function countDemo() {
  return db.subjects.filter((s) => s.demo === true).count();
}
