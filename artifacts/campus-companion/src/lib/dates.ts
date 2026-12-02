export const dateKey = (d: Date | string) => {
  const x = typeof d === "string" ? new Date(d.length === 10 ? d + "T12:00:00" : d) : d;
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
};
export const today = () => dateKey(new Date());
export const addDays = (d: string, n: number) => {
  const x = new Date(d + "T12:00:00");
  x.setDate(x.getDate() + n);
  return dateKey(x);
};
export const addMonths = (d: string, n: number) => {
  const x = new Date(d + "T12:00:00");
  x.setMonth(x.getMonth() + n);
  return dateKey(x);
};
/** Whole days from a to b (b - a). */
export const daysBetween = (a: string, b: string) =>
  Math.round((new Date(b + "T12:00:00").getTime() - new Date(a + "T12:00:00").getTime()) / 86400000);
export const fmtDate = (d: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) =>
  d ? new Date(d.length === 10 ? d + "T12:00:00" : d).toLocaleDateString("fr-FR", opts) : "Non définie";
export const fmtLong = (d: string) => fmtDate(d, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
export const startOfWeek = (d: string) => {
  const x = new Date(d + "T12:00:00");
  const day = (x.getDay() + 6) % 7;
  x.setDate(x.getDate() - day);
  return dateKey(x);
};
export const fmtMinutes = (m: number) => (m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}` : `${m} min`);
