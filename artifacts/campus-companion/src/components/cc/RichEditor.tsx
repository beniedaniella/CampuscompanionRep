import { useEffect, useRef, useState } from "react";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import { TableKit } from "@tiptap/extension-table";
import { Placeholder } from "@tiptap/extension-placeholder";
import {
  Bold, Heading1, Heading2, Heading3, ImagePlus, Italic, Link2, List, ListOrdered, Pilcrow, Quote, Redo2, Table2, Undo2, StickyNote, BookMarked, Rows3, Columns3, Trash2, Check, Loader2, AlertTriangle, LayoutList,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type SaveState = "idle" | "saving" | "saved" | "error";

function Btn({ onClick, active, label, children, disabled }: { onClick: () => void; active?: boolean; label: string; children: React.ReactNode; disabled?: boolean }) {
  return (
    <button type="button" title={label} aria-label={label} disabled={disabled} onMouseDown={(e) => e.preventDefault()} onClick={onClick} className={cn("grid size-9 shrink-0 place-items-center rounded-lg text-foreground transition-colors hover:bg-muted disabled:opacity-40", active && "bg-primary/12 text-primary")}>
      {children}
    </button>
  );
}

function fileToDataUrl(file: File) {
  return new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result));
    r.onerror = () => rej(r.error);
    r.readAsDataURL(file);
  });
}

function Toolbar({ editor }: { editor: Editor }) {
  const imgRef = useRef<HTMLInputElement>(null);
  const inTable = editor.isActive("table");
  return (
    <div className="sticky top-[61px] z-10 flex gap-0.5 overflow-x-auto rounded-t-2xl border-b border-border bg-card/95 p-1.5 backdrop-blur lg:top-0" role="toolbar" aria-label="Mise en forme">
      <Btn label="Annuler" onClick={() => editor.chain().focus().undo().run()} disabled={!editor.can().undo()}><Undo2 className="size-4" /></Btn>
      <Btn label="Rétablir" onClick={() => editor.chain().focus().redo().run()} disabled={!editor.can().redo()}><Redo2 className="size-4" /></Btn>
      <span className="mx-1 w-px shrink-0 bg-border" />
      <Btn label="Titre de section" active={editor.isActive("heading", { level: 1 })} onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}><Heading1 className="size-4" /></Btn>
      <Btn label="Sous-titre" active={editor.isActive("heading", { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}><Heading2 className="size-4" /></Btn>
      <Btn label="Sous-section" active={editor.isActive("heading", { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}><Heading3 className="size-4" /></Btn>
      <Btn label="Paragraphe" active={editor.isActive("paragraph")} onClick={() => editor.chain().focus().setParagraph().run()}><Pilcrow className="size-4" /></Btn>
      <span className="mx-1 w-px shrink-0 bg-border" />
      <Btn label="Gras" active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()}><Bold className="size-4" /></Btn>
      <Btn label="Italique" active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()}><Italic className="size-4" /></Btn>
      <Btn label="Liste à puces" active={editor.isActive("bulletList")} onClick={() => editor.chain().focus().toggleBulletList().run()}><List className="size-4" /></Btn>
      <Btn label="Liste numérotée" active={editor.isActive("orderedList")} onClick={() => editor.chain().focus().toggleOrderedList().run()}><ListOrdered className="size-4" /></Btn>
      <Btn label="Citation" active={editor.isActive("blockquote")} onClick={() => editor.chain().focus().toggleBlockquote().run()}><Quote className="size-4" /></Btn>
      <Btn
        label="Lien"
        active={editor.isActive("link")}
        onClick={() => {
          const prev = (editor.getAttributes("link")["href"] as string | undefined) ?? "https://";
          const url = window.prompt("Adresse du lien (laisser vide pour retirer)", prev);
          if (url === null) return;
          if (!url) editor.chain().focus().extendMarkRange("link").unsetLink().run();
          else editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
        }}
      >
        <Link2 className="size-4" />
      </Btn>
      <Btn label="Image" onClick={() => imgRef.current?.click()}><ImagePlus className="size-4" /></Btn>
      <input
        ref={imgRef}
        type="file"
        accept="image/*"
        hidden
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          if (f.size > 4 * 1024 * 1024) {
            window.alert("Image trop lourde (max 4 Mo dans le texte). Ajoute-la plutôt en pièce jointe.");
            return;
          }
          editor.chain().focus().setImage({ src: await fileToDataUrl(f), alt: f.name }).run();
        }}
      />
      <span className="mx-1 w-px shrink-0 bg-border" />
      <Btn label="Insérer un tableau" onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}><Table2 className="size-4" /></Btn>
      {inTable && (
        <>
          <Btn label="Ajouter une ligne" onClick={() => editor.chain().focus().addRowAfter().run()}><Rows3 className="size-4" /></Btn>
          <Btn label="Ajouter une colonne" onClick={() => editor.chain().focus().addColumnAfter().run()}><Columns3 className="size-4" /></Btn>
          <Btn label="Supprimer le tableau" onClick={() => editor.chain().focus().deleteTable().run()}><Trash2 className="size-4" /></Btn>
        </>
      )}
      <span className="mx-1 w-px shrink-0 bg-border" />
      <Btn label="Note personnelle" onClick={() => editor.chain().focus().insertContent("<blockquote><p><strong>📝 Note personnelle :</strong> </p></blockquote><p></p>").run()}><StickyNote className="size-4" /></Btn>
      <Btn label="Références bibliographiques" onClick={() => editor.chain().focus().insertContent("<h2>Références bibliographiques</h2><ol><li><p>Auteur, A. (Année). Titre. Source.</p></li></ol><p></p>").run()}><BookMarked className="size-4" /></Btn>
      <Btn label="Modèle de section" onClick={() => editor.chain().focus().insertContent("<h1>Section</h1><h2>Sous-section</h2><p></p>").run()}><LayoutList className="size-4" /></Btn>
    </div>
  );
}

export function SaveIndicator({ state }: { state: SaveState }) {
  if (state === "idle") return <span className="text-xs text-muted-foreground">Enregistrement automatique</span>;
  if (state === "saving") return <span className="flex items-center gap-1 text-xs font-semibold text-muted-foreground" role="status"><Loader2 className="size-3.5 animate-spin" />Enregistrement…</span>;
  if (state === "saved") return <span className="flex items-center gap-1 text-xs font-semibold text-success" role="status"><Check className="size-3.5" />Enregistré</span>;
  return <span className="flex items-center gap-1 text-xs font-semibold text-destructive" role="alert"><AlertTriangle className="size-3.5" />Erreur d'enregistrement</span>;
}

/** Rich text editor with debounced auto-save. */
export function RichEditor({ initial, onSave, onStateChange, placeholder }: { initial: string; onSave: (html: string, text: string) => Promise<void>; onStateChange: (s: SaveState) => void; placeholder?: string }) {
  const timer = useRef<number | undefined>(undefined);
  const pending = useRef<null | (() => Promise<void>)>(null);
  const [, force] = useState(0);
  const flush = async () => {
    window.clearTimeout(timer.current);
    const p = pending.current;
    pending.current = null;
    if (p) await p();
  };
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ link: { openOnClick: false, autolink: true } }),
      Image.configure({ allowBase64: true }),
      TableKit.configure({ table: { resizable: false } }),
      Placeholder.configure({ placeholder: placeholder ?? "Rédige ici le contenu intégral du chapitre…" }),
    ],
    content: initial || "",
    editorProps: { attributes: { class: "prose-cc min-h-[50vh] px-4 py-4 sm:px-6", "aria-label": "Contenu du chapitre" } },
    onSelectionUpdate: () => force((n) => n + 1),
    onUpdate: ({ editor: ed }) => {
      onStateChange("saving");
      pending.current = async () => {
        try {
          await onSave(ed.getHTML(), ed.getText());
          onStateChange("saved");
        } catch (e) {
          console.error(e);
          onStateChange("error");
        }
      };
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => void flush(), 700);
    },
  });
  useEffect(() => {
    const onHide = () => void flush();
    window.addEventListener("pagehide", onHide);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("pagehide", onHide);
      document.removeEventListener("visibilitychange", onHide);
      void flush();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!editor) return <div className="min-h-[50vh] animate-pulse rounded-xl bg-muted" />;
  return (
    <div className="rounded-2xl border border-border bg-card shadow-soft">
      <Toolbar editor={editor} />
      <EditorContent editor={editor} />
    </div>
  );
}
