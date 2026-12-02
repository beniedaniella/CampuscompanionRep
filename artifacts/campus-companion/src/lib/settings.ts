import { useLiveQuery } from "dexie-react-hooks";
import { db } from "./db";

export interface Profile {
  name: string;
  university: string;
  faculty: string;
  department: string;
  level: string;
  academicYear: string;
  semester: string;
  field: string;
}
export interface AppSettings {
  profile: Profile;
  theme: "soft" | "lavender" | "kawaii";
  dark: boolean;
  fontScale: number;
  intervals: number[];
  dailyTarget: number;
  newPerDay: number;
  notifications: boolean;
  defaultReminder: number;
  legacyMigrated: boolean;
  lastBackupAt: string;
}
export const DEFAULT_SETTINGS: AppSettings = {
  profile: { name: "", university: "", faculty: "", department: "", level: "", academicYear: "", semester: "", field: "" },
  theme: "soft",
  dark: false,
  fontScale: 1,
  intervals: [1, 3, 7, 14, 30],
  dailyTarget: 5,
  newPerDay: 2,
  notifications: false,
  defaultReminder: 30,
  legacyMigrated: false,
  lastBackupAt: "",
};
const KEY = "app";
export async function getSettings(): Promise<AppSettings> {
  const row = await db.settings.get(KEY);
  const v = (row?.value ?? {}) as Partial<AppSettings>;
  return { ...DEFAULT_SETTINGS, ...v, profile: { ...DEFAULT_SETTINGS.profile, ...(v.profile ?? {}) } };
}
export async function saveSettings(patch: Partial<AppSettings>) {
  const cur = await getSettings();
  const next = { ...cur, ...patch };
  await db.settings.put({ key: KEY, value: next });
  try {
    localStorage.setItem("cc-theme", JSON.stringify({ theme: next.theme, dark: next.dark, fontScale: next.fontScale }));
  } catch {
    /* storage may be unavailable */
  }
  return next;
}
export function useSettings(): AppSettings {
  return useLiveQuery(getSettings, [], DEFAULT_SETTINGS) ?? DEFAULT_SETTINGS;
}
