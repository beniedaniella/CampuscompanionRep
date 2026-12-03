import JSZip from "jszip";
import { db, DATA_TABLES, stamp, type Attachment, type DataTable } from "./db";
import { today } from "./dates";
import { isLegacyBackup, convertLegacy, type LegacyState } from "./legacy";
import { getSettings, type AppSettings } from "./settings";

export const BACKUP_FORMAT = "campus-companion-backup";
export const BACKUP_VERSION = 3;
export const APP_VERSION = "2.1.0";

export interface BackupFile {
  format: typeof BACKUP_FORMAT;
  version: number;
  appVersion: string;
  exportedAt: string;
  tables: Partial<Record<DataTable, unknown[]>>;
  attachments: Omit<Attachment, "blob">[];
}

export async function collectData(): Promise<BackupFile> {
  const tables: Partial<Record<DataTable, unknown[]>> = {};
  for (const t of DATA_TABLES) tables[t] = await db.table(t).toArray();
  const atts = await db.attachments.toArray();
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    appVersion: APP_VERSION,
    exportedAt: new Date().toISOString(),
    tables,
    attachments: atts.map((attachment) => {
      const copy = { ...attachment } as Partial<Attachment>;
      delete copy.blob;
      return copy as Omit<Attachment, "blob">;
    }),
  };
}

export function download(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export async function exportJSON() {
  const data = await collectData();
  download(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }), `campus-companion-${today()}.json`);
}

export async function buildZip(): Promise<Blob> {
  const data = await collectData();
  const zip = new JSZip();
  zip.file("data.json", JSON.stringify(data, null, 2));
  const atts = await db.attachments.toArray();
  for (const a of atts) zip.file(`attachments/${a.id}`, a.blob);
  zip.file(
    "LISEZMOI.txt",
    `Sauvegarde complète Campus Companion ${APP_VERSION}\nCréée le ${new Date().toLocaleString("fr-FR")}\n\ndata.json : données structurées\nattachments/ : pièces jointes (${atts.length} fichier(s))\n\nRestauration : Paramètres → Sauvegarde → Restaurer.`,
  );
  return zip.generateAsync({ type: "blob" });
}
export async function exportZIP() {
  download(await buildZip(), `campus-companion-complet-${today()}.zip`);
}

const csvCell = (v: unknown) => {
  const s = Array.isArray(v) ? v.join(" | ") : v == null ? "" : String(v);
  return /[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
export function toCSV(rows: Record<string, unknown>[], columns: [string, string][]) {
  const head = columns.map((c) => csvCell(c[1])).join(";");
  const body = rows.map((r) => columns.map((c) => csvCell(r[c[0]])).join(";"));
  return "\uFEFF" + [head, ...body].join("\n");
}
export async function exportCSV(kind: "chapters" | "tasks" | "events" | "exams" | "revisions" | "documents") {
  const subjects = new Map((await db.subjects.toArray()).map((s) => [s.id, s.name]));
  let csv = "";
  if (kind === "chapters") {
    const rows = (await db.chapters.toArray()).map((c) => ({ ...c, subject: subjects.get(c.subjectId) ?? "" }));
    csv = toCSV(rows, [["subject", "Matière"], ["title", "Chapitre"], ["status", "Statut"], ["mastery", "Maîtrise (0-5)"], ["difficulty", "Difficulté"], ["priority", "Priorité"], ["firstStudiedAt", "Première étude"], ["lastReviewAt", "Dernière révision"], ["nextReview", "Prochaine révision"], ["timeSpent", "Temps (min)"]]);
  } else if (kind === "tasks") {
    const rows = (await db.tasks.toArray()).map((t) => ({ ...t, subject: subjects.get(t.subjectId) ?? "" }));
    csv = toCSV(rows, [["title", "Titre"], ["type", "Type"], ["subject", "Matière"], ["status", "Statut"], ["priority", "Priorité"], ["dueDate", "Date limite"], ["estimatedMinutes", "Temps estimé (min)"], ["actualMinutes", "Temps réel (min)"], ["members", "Membres"]]);
  } else if (kind === "events") {
    const rows = (await db.events.toArray()).map((e) => ({ ...e, subject: subjects.get(e.subjectId) ?? "" }));
    csv = toCSV(rows, [["title", "Titre"], ["type", "Type"], ["date", "Date"], ["startTime", "Début"], ["endTime", "Fin"], ["location", "Lieu"], ["subject", "Matière"], ["teacher", "Responsable"], ["recurrence", "Récurrence"], ["status", "Statut"]]);
  } else if (kind === "exams") {
    const rows = (await db.exams.toArray()).map((exam) => ({
      ...exam,
      subject: subjects.get(exam.subjectId) ?? "",
      chapters: exam.chapterIds.join(" | "),
    }));
    csv = toCSV(rows, [["title", "Intitulé"], ["subject", "Matière"], ["date", "Date"], ["coefficient", "Coefficient"], ["chapters", "Chapitres"], ["notes", "Notes"]]);
  } else if (kind === "revisions") {
    const rows = (await db.revisionHistory.toArray()).map((r) => ({ ...r, subject: subjects.get(r.subjectId) ?? "" }));
    csv = toCSV(rows, [["date", "Date"], ["chapterTitle", "Chapitre"], ["subject", "Matière"], ["duration", "Durée (min)"], ["rating", "Résultat (0-4)"], ["difficulties", "Difficultés"], ["nextReview", "Prochaine échéance"], ["notes", "Notes"]]);
  } else {
    const rows = (await db.documents.toArray()).map((d) => ({ ...d, subject: subjects.get(d.subjectId) ?? "", stored: d.attachmentId ? "Fichier sur l'appareil" : d.url ? "Lien externe" : "Métadonnées" }));
    csv = toCSV(rows, [["title", "Titre"], ["author", "Auteur"], ["type", "Type"], ["subject", "Matière"], ["year", "Année"], ["source", "Source"], ["keywords", "Mots-clés"], ["stored", "Stockage"], ["url", "Lien"]]);
  }
  download(new Blob([csv], { type: "text/csv;charset=utf-8" }), `campus-companion-${kind}-${today()}.csv`);
}

/* ---------------- Restore ---------------- */

export interface RestorePreview {
  kind: "current" | "legacy";
  version: number;
  exportedAt: string;
  counts: Record<string, number>;
  attachmentsInFile: number;
  warnings: string[];
  payload: { current?: BackupFile; blobs?: Map<string, Blob>; legacy?: LegacyState };
}

export async function readBackupFile(file: File): Promise<RestorePreview> {
  let json: unknown;
  const blobs = new Map<string, Blob>();
  const warnings: string[] = [];
  if (file.name.toLowerCase().endsWith(".zip") || file.type.includes("zip")) {
    let zip: JSZip;
    try {
      zip = await JSZip.loadAsync(file);
    } catch {
      throw new Error("Le fichier ZIP est illisible ou corrompu.");
    }
    const data = zip.file("data.json");
    if (!data) throw new Error("Ce ZIP ne contient pas de fichier data.json : ce n'est pas une sauvegarde Campus Companion.");
    json = JSON.parse(await data.async("string"));
    const files = zip.folder("attachments");
    const entries: Promise<void>[] = [];
    files?.forEach((path, f) => {
      if (!f.dir) entries.push(f.async("blob").then((b) => void blobs.set(path, b)));
    });
    await Promise.all(entries);
  } else {
    try {
      json = JSON.parse(await file.text());
    } catch {
      throw new Error("Le fichier n'est pas un JSON valide.");
    }
  }
  const legacy = isLegacyBackup(json);
  if (legacy) {
    const conv = convertLegacy(legacy);
    return {
      kind: "legacy",
      version: 1,
      exportedAt: ((json as Record<string, unknown>)["exportedAt"] as string) ?? "",
      counts: { Matières: conv.subjects.length, Chapitres: conv.chapters.length, "Séances de révision": conv.revisionHistory.length, Travaux: conv.tasks.length, Événements: conv.events.length, Documents: conv.documents.length },
      attachmentsInFile: 0,
      warnings: ["Sauvegarde de la première version (v1) : elle sera convertie au nouveau format. Les fichiers binaires n'étaient pas inclus dans les sauvegardes v1."],
      payload: { legacy },
    };
  }
  const o = json as Partial<BackupFile>;
  if (!o || o.format !== BACKUP_FORMAT || !o.tables || typeof o.tables !== "object" || Array.isArray(o.tables)) {
    throw new Error("Format non reconnu : ce fichier n'est pas une sauvegarde Campus Companion.");
  }
  if (!Number.isInteger(o.version) || o.version! < 2 || o.version! > BACKUP_VERSION) {
    throw new Error(`Version ${o.version} non prise en charge par cette version de l'application (versions 2 à ${BACKUP_VERSION}). Mets l'application à jour.`);
  }
  for (const [table, rows] of Object.entries(o.tables)) {
    if (!DATA_TABLES.includes(table as DataTable) || !Array.isArray(rows)) {
      throw new Error(`La sauvegarde contient une table ou une liste invalide : ${table}.`);
    }
  }
  if (o.attachments !== undefined && !Array.isArray(o.attachments)) {
    throw new Error("La liste des pièces jointes est invalide.");
  }
  const labels: Partial<Record<DataTable, string>> = { subjects: "Matières", chapters: "Chapitres", events: "Événements", exams: "Examens", grades: "Notes", tasks: "Travaux", revisionHistory: "Séances de révision", documents: "Documents", flashcards: "Flashcards", questions: "Questions", studySessions: "Séances d'étude", academicYears: "Années académiques", semesters: "Semestres" };
  const counts: Record<string, number> = {};
  for (const [t, l] of Object.entries(labels)) counts[l] = (o.tables[t as DataTable] ?? []).length;
  const atts = o.attachments ?? [];
  const missing = atts.filter((a) => !blobs.has(a.id)).length;
  if (missing) warnings.push(`${missing} pièce(s) jointe(s) référencée(s) mais absente(s) du fichier (une sauvegarde JSON ne contient pas les fichiers ; utilise le ZIP complet).`);
  counts["Pièces jointes"] = atts.length - missing;
  return { kind: "current", version: o.version!, exportedAt: o.exportedAt ?? "", counts, attachmentsInFile: blobs.size, warnings, payload: { current: o as BackupFile, blobs } };
}

/** Stores a full safety copy (without blobs) inside the database and returns it for download. */
export async function createSafetyBackup(reason: string) {
  const data = await collectData();
  const json = JSON.stringify(data);
  await db.backups.add(stamp({ label: `Sauvegarde de sécurité ${new Date().toLocaleString("fr-FR")}`, reason, size: json.length, json }));
  const all = await db.backups.orderBy("createdAt").toArray();
  if (all.length > 5) await db.backups.bulkDelete(all.slice(0, all.length - 5).map((b) => b.id));
  return json;
}

/**
 * Applies a restore in a single transaction: if anything fails, Dexie rolls back and
 * existing data stays untouched. Replace mode makes a safety backup first.
 */
export async function applyRestore(p: RestorePreview, mode: "merge" | "replace") {
  if (mode === "replace") await createSafetyBackup("Avant restauration (remplacement)");
  if (p.kind === "legacy" && p.payload.legacy) {
    const legacy = p.payload.legacy;
    const converted = convertLegacy(legacy);
    const current = await getSettings();
    const nextSettings: AppSettings = {
      ...current,
      profile: {
        ...current.profile,
        name: legacy.profile?.name || current.profile.name,
        university: legacy.profile?.university || current.profile.university,
        faculty: legacy.profile?.faculty || current.profile.faculty,
        level: legacy.profile?.level || current.profile.level,
      },
      theme: legacy.theme === "lavender" || legacy.theme === "kawaii" || legacy.theme === "soft" ? legacy.theme : current.theme,
      dark: legacy.dark ?? current.dark,
      intervals: legacy.settings?.intervals?.length ? legacy.settings.intervals : current.intervals,
      dailyTarget: legacy.settings?.dailyTarget ?? current.dailyTarget,
      legacyMigrated: true,
    };
    const tables = [...DATA_TABLES.map((table) => db.table(table)), db.attachments];
    await db.transaction("rw", tables, async () => {
      if (mode === "replace") {
        for (const table of DATA_TABLES) if (table !== "settings") await db.table(table).clear();
        await db.attachments.clear();
      }
      await db.subjects.bulkPut(converted.subjects);
      await db.chapters.bulkPut(converted.chapters);
      await db.revisionHistory.bulkPut(converted.revisionHistory);
      await db.tasks.bulkPut(converted.tasks);
      await db.events.bulkPut(converted.events);
      await db.exams.bulkPut(converted.exams);
      await db.documents.bulkPut(converted.documents);
      await db.settings.put({ key: "app", value: nextSettings });
    });
    try {
      localStorage.setItem("cc-theme", JSON.stringify({ theme: nextSettings.theme, dark: nextSettings.dark, fontScale: nextSettings.fontScale }));
    } catch {
      /* Local storage may be unavailable; IndexedDB remains the source of truth. */
    }
    return;
  }
  const current = p.payload.current;
  if (!current) throw new Error("Données de restauration manquantes.");
  const blobs = p.payload.blobs ?? new Map<string, Blob>();
  const tables = [...DATA_TABLES.map((t) => db.table(t)), db.table("attachments")];
  await db.transaction("rw", tables, async () => {
    if (mode === "replace") {
      for (const t of DATA_TABLES) await db.table(t).clear();
      await db.attachments.clear();
    }
    for (const t of DATA_TABLES) {
      const rows = normalizeBackupRows(t, current);
      if (Array.isArray(rows) && rows.length) await db.table(t).bulkPut(rows);
    }
    const atts: Attachment[] = [];
    for (const a of current.attachments ?? []) {
      const b = blobs.get(a.id);
      if (b) atts.push({ ...a, blob: new Blob([b], { type: a.mime }) });
    }
    if (atts.length) await db.attachments.bulkPut(atts);
  });
}

function normalizeBackupRows(table: DataTable, backup: BackupFile): unknown[] | undefined {
  const rows = backup.tables[table];
  if (!Array.isArray(rows) || backup.version >= 3) return rows;
  if (table === "exams") {
    const titles = new Map(
      (backup.tables.events ?? []).flatMap((row) => {
        if (!row || typeof row !== "object" || !("id" in row) || !("title" in row)) return [];
        return [[String(row.id), String(row.title)] as const];
      }),
    );
    return rows.map((row) => {
      if (!row || typeof row !== "object" || Array.isArray(row)) throw new Error("Une ligne d'examen de la sauvegarde est invalide.");
      const exam = row as Record<string, unknown>;
      const coefficient = Number(exam.coefficient);
      return {
        ...exam,
        title: typeof exam.title === "string" && exam.title.trim() ? exam.title : titles.get(String(exam.eventId ?? "")) ?? "Examen",
        coefficient: Number.isFinite(coefficient) && coefficient > 0 ? coefficient : 1,
        notes: typeof exam.notes === "string" ? exam.notes : "",
        chapterIds: Array.isArray(exam.chapterIds) ? exam.chapterIds : [],
      };
    });
  }
  if (table === "grades") {
    return rows.map((row) => {
      if (!row || typeof row !== "object" || Array.isArray(row)) throw new Error("Une ligne de note de la sauvegarde est invalide.");
      const grade = row as Record<string, unknown>;
      return { ...grade, examId: typeof grade.examId === "string" ? grade.examId : "" };
    });
  }
  return rows;
}
