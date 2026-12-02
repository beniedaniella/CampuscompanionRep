import { db, stamp } from "./db";
import { getSettings } from "./settings";
import { expandOccurrences } from "./agenda";
import { publicAsset } from "./utils";
import { addDays, today } from "./dates";

/**
 * Local reminders: checked every minute while the app (or its installed window) is open.
 * Browsers do not allow a web app to schedule exact notifications when it is fully closed.
 */
export function startReminderLoop() {
  const tick = async () => {
    try {
      const s = await getSettings();
      if (!s.notifications || typeof Notification === "undefined" || Notification.permission !== "granted") return;
      const t = today();
      const events = await db.events.toArray();
      const now = Date.now();
      for (const occ of expandOccurrences(events, t, addDays(t, 1))) {
        if (!occ.event.startTime || occ.cancelled) continue;
        const start = new Date(`${occ.date}T${occ.event.startTime}:00`).getTime();
        for (const m of occ.event.reminders) {
          const fireAt = start - m * 60000;
          if (now >= fireAt && now < start) {
            const key = `${occ.event.id}|${occ.date}|${m}`;
            if (await db.notifications.where("key").equals(key).count()) continue;
            await db.notifications.add(stamp({ key, firedAt: new Date().toISOString() }));
            const body = `${occ.event.startTime}${occ.event.location ? " · " + occ.event.location : ""}`;
            const reg = await navigator.serviceWorker?.getRegistration?.();
            if (reg) await reg.showNotification(occ.event.title, { body, icon: publicAsset("icons/icon-192.png"), tag: key });
            else new Notification(occ.event.title, { body, icon: publicAsset("icons/icon-192.png") });
          }
        }
      }
      const dueKey = `revisions|${t}`;
      const due = await db.chapters.where("nextReview").belowOrEqual(t).filter((c) => !!c.nextReview).count();
      if (due > 0 && new Date().getHours() >= 8 && !(await db.notifications.where("key").equals(dueKey).count())) {
        await db.notifications.add(stamp({ key: dueKey, firedAt: new Date().toISOString() }));
        new Notification("Mes révisions du jour", { body: `${due} chapitre(s) à réviser aujourd'hui.`, icon: publicAsset("icons/icon-192.png") });
      }
    } catch (e) {
      console.warn("Rappels", e);
    }
  };
  void tick();
  const id = window.setInterval(tick, 60000);
  return () => window.clearInterval(id);
}
