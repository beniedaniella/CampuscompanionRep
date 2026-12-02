import { useState } from "react";
import { ExternalLink, FileDown, FileText, HardDrive, Link2, Pencil, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Pill } from "./ui";
import { DocumentDialog } from "./forms";
import { db, touch, type DocumentItem } from "@/lib/db";
import { deleteDocument, fmtSize, openBlob } from "@/lib/actions";
import { useLiveQuery } from "dexie-react-hooks";
import { cn } from "@/lib/utils";

export function DocumentRow({ doc, subjectName, chapterTitle }: { doc: DocumentItem; subjectName?: string | undefined; chapterTitle?: string | undefined }) {
  const att = useLiveQuery(() => (doc.attachmentId ? db.attachments.get(doc.attachmentId) : undefined), [doc.attachmentId]);
  const [edit, setEdit] = useState(false);
  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-3">
      <div className={cn("grid size-10 place-items-center rounded-xl", doc.attachmentId ? "bg-secondary text-secondary-foreground" : doc.url ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground")}>
        {doc.attachmentId ? <HardDrive className="size-5" /> : doc.url ? <Link2 className="size-5" /> : <FileText className="size-5" />}
      </div>
      <div className="min-w-0">
        <div className="truncate font-semibold">{doc.title}</div>
        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          <Pill tone={doc.attachmentId ? "primary" : doc.url ? "highlight" : "muted"}>{doc.attachmentId ? "Fichier sur l'appareil" : doc.url ? "Lien externe" : "Référence"}</Pill>
          <span>{doc.type}</span>
          {doc.author && <span>· {doc.author}</span>}
          {doc.year && <span>· {doc.year}</span>}
          {subjectName && <span>· {subjectName}</span>}
          {chapterTitle && <span>· {chapterTitle}</span>}
          {att && <span>· {fmtSize(att.size)}</span>}
          {doc.attachmentId && att === undefined && <span className="text-destructive">· fichier manquant</span>}
        </div>
      </div>
      <div className="flex shrink-0 gap-1">
        <Button size="icon" variant="ghost" aria-label={doc.favorite ? "Retirer des favoris" : "Ajouter aux favoris"} onClick={() => db.documents.put(touch({ ...doc, favorite: !doc.favorite }))}>
          <Star className={cn("size-4", doc.favorite && "fill-highlight text-highlight-foreground")} />
        </Button>
        {att && (
          <>
            <Button size="icon" variant="ghost" aria-label="Ouvrir le fichier" onClick={() => openBlob(att.blob, att.name)}><ExternalLink className="size-4" /></Button>
            <Button size="icon" variant="ghost" className="hidden sm:inline-flex" aria-label="Télécharger le fichier" onClick={() => openBlob(att.blob, att.name, true)}><FileDown className="size-4" /></Button>
          </>
        )}
        {!att && doc.url && (
          <Button size="icon" variant="ghost" asChild><a href={doc.url} target="_blank" rel="noopener noreferrer" aria-label="Ouvrir le lien"><ExternalLink className="size-4" /></a></Button>
        )}
        <Button size="icon" variant="ghost" aria-label="Modifier" onClick={() => setEdit(true)}><Pencil className="size-4" /></Button>
        <Button size="icon" variant="ghost" aria-label="Supprimer" onClick={async () => { if (window.confirm(`Supprimer « ${doc.title} » ?`)) { await deleteDocument(doc.id); toast.success("Ressource supprimée"); } }}><Trash2 className="size-4" /></Button>
      </div>
      <DocumentDialog open={edit} onOpenChange={setEdit} doc={doc} />
    </li>
  );
}
