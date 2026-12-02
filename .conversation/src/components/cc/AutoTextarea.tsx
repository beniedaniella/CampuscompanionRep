import { useEffect, useRef, useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import { SaveIndicator, type SaveState } from "./RichEditor";

/** Textarea that auto-saves (debounced) and shows its save state. */
export function AutoTextarea({ id, value, onSave, rows = 5, placeholder }: { id: string; value: string; onSave: (v: string) => Promise<void>; rows?: number; placeholder?: string }) {
  const [v, setV] = useState(value);
  const [state, setState] = useState<SaveState>("idle");
  const timer = useRef<number | undefined>(undefined);
  const latest = useRef(value);
  useEffect(() => {
    if (state !== "saving") setV(value);
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  const save = async (val: string) => {
    try {
      await onSave(val);
      setState("saved");
    } catch {
      setState("error");
    }
  };
  useEffect(() => () => {
    if (timer.current) {
      window.clearTimeout(timer.current);
      void onSave(latest.current);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="grid gap-1">
      <Textarea
        id={id}
        rows={rows}
        value={v}
        placeholder={placeholder}
        onChange={(e) => {
          setV(e.target.value);
          latest.current = e.target.value;
          setState("saving");
          window.clearTimeout(timer.current);
          timer.current = window.setTimeout(() => {
            timer.current = undefined;
            void save(latest.current);
          }, 600);
        }}
      />
      <div className="flex justify-end"><SaveIndicator state={state} /></div>
    </div>
  );
}
