import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "./ui";
import { reschedule } from "@/lib/actions";
import type { Chapter } from "@/lib/db";
import { fmtDate, today } from "@/lib/dates";

export function RescheduleDialog({ chapter, onClose }: { chapter: Chapter | null; onClose: () => void }) {
  const [date, setDate] = useState("");
  const [reason, setReason] = useState("");
  useEffect(() => {
    if (chapter) {
      setDate(chapter.nextReview || today());
      setReason("");
    }
  }, [chapter]);
  return (
    <Dialog open={!!chapter} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display">Modifier la prochaine révision</DialogTitle>
          <DialogDescription>
            {chapter?.title} — date actuelle : {fmtDate(chapter?.nextReview ?? "")}. L'historique des séances est conservé.
          </DialogDescription>
        </DialogHeader>
        <Field label="Nouvelle date" htmlFor="rs-date"><Input id="rs-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        <Field label="Raison (facultatif)" htmlFor="rs-reason"><Input id="rs-reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Ex. stage, examen avancé…" /></Field>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose}>Annuler</Button>
          <Button
            disabled={!date}
            onClick={async () => {
              if (!chapter) return;
              await reschedule(chapter.id, date, reason || "Modification manuelle");
              toast.success(`Prochaine révision fixée au ${fmtDate(date)}`);
              onClose();
            }}
          >
            Enregistrer
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
