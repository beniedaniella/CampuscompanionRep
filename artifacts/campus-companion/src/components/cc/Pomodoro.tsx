import { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Section } from "./ui";
import { publicAsset } from "@/lib/utils";

/** Pomodoro timer based on wall-clock time (keeps counting correctly if the tab sleeps). */
export function Pomodoro() {
  const [work, setWork] = useState(25);
  const [brk, setBrk] = useState(5);
  const [phase, setPhase] = useState<"travail" | "pause">("travail");
  const [endAt, setEndAt] = useState<number | null>(null);
  const [left, setLeft] = useState(25 * 60);
  const [cycles, setCycles] = useState(0);
  const tick = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (endAt === null) return;
    tick.current = window.setInterval(() => {
      const s = Math.max(0, Math.round((endAt - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) {
        const next = phase === "travail" ? "pause" : "travail";
        if (phase === "travail") setCycles((c) => c + 1);
        try {
          if (typeof Notification !== "undefined" && Notification.permission === "granted") new Notification(next === "pause" ? "Pause de travail" : "Au travail", { body: "Pomodoro — Campus Companion", icon: publicAsset("icons/icon-192.png") });
        } catch {
          /* ignore */
        }
        navigator.vibrate?.(300);
        const mins = next === "pause" ? brk : work;
        setPhase(next);
        setEndAt(Date.now() + mins * 60000);
        setLeft(mins * 60);
      }
    }, 500);
    return () => window.clearInterval(tick.current);
  }, [endAt, phase, work, brk]);

  const running = endAt !== null;
  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");
  return (
    <Section title="Minuteur Pomodoro">
      <div className="flex flex-col items-center gap-3">
        <div className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{phase === "travail" ? "Concentration" : "Pause"} · {cycles} cycle(s)</div>
        <div className="font-display text-6xl font-semibold tabular-nums" aria-live="polite">{mm}:{ss}</div>
        <div className="flex gap-2">
          <Button onClick={() => (running ? (setEndAt(null)) : setEndAt(Date.now() + left * 1000))}>{running ? <><Pause className="size-4" />Pause</> : <><Play className="size-4" />Démarrer</>}</Button>
          <Button variant="outline" onClick={() => { setEndAt(null); setPhase("travail"); setLeft(work * 60); }}><RotateCcw className="size-4" />Réinitialiser</Button>
        </div>
        <div className="flex gap-3 text-xs">
          <label className="flex items-center gap-1">Travail
            <input type="number" min={5} max={90} value={work} disabled={running} onChange={(e) => { const v = Math.max(1, Number(e.target.value) || 25); setWork(v); if (phase === "travail") setLeft(v * 60); }} className="w-14 rounded border border-input bg-background px-1 py-0.5" /> min
          </label>
          <label className="flex items-center gap-1">Pause
            <input type="number" min={1} max={30} value={brk} disabled={running} onChange={(e) => setBrk(Math.max(1, Number(e.target.value) || 5))} className="w-14 rounded border border-input bg-background px-1 py-0.5" /> min
          </label>
        </div>
      </div>
    </Section>
  );
}
