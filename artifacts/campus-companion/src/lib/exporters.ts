import { jsPDF } from "jspdf";
import TurndownService from "turndown";
// @ts-expect-error no types shipped
import { gfm } from "turndown-plugin-gfm";
import { download } from "./backup";

export function htmlToMarkdown(html: string) {
  const td = new TurndownService({ headingStyle: "atx", bulletListMarker: "-", codeBlockStyle: "fenced" });
  td.use(gfm);
  return td.turndown(html || "");
}
export function exportMarkdown(title: string, meta: string[], html: string) {
  const md = `# ${title}\n\n${meta.map((m) => `- ${m}`).join("\n")}\n\n---\n\n${htmlToMarkdown(html)}\n`;
  download(new Blob([md], { type: "text/markdown;charset=utf-8" }), `${slug(title)}.md`);
}
export const slug = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase() || "export";

/** Text-based PDF renderer: headings, paragraphs, lists, quotes, tables and images. */
export function renderPdf(title: string, meta: string[], html: string, filename?: string) {
  const pdf = new jsPDF({ unit: "pt", format: "a4" });
  const W = pdf.internal.pageSize.getWidth();
  const H = pdf.internal.pageSize.getHeight();
  const M = 48;
  let y = M;
  const ensure = (h: number) => {
    if (y + h > H - M) {
      pdf.addPage();
      y = M;
    }
  };
  const write = (text: string, size: number, style: "normal" | "bold" | "italic" = "normal", indent = 0, gap = 6) => {
    if (!text.trim()) return;
    pdf.setFont("helvetica", style);
    pdf.setFontSize(size);
    const lines = pdf.splitTextToSize(text, W - M * 2 - indent) as string[];
    for (const l of lines) {
      ensure(size * 1.35);
      pdf.text(l, M + indent, y + size);
      y += size * 1.35;
    }
    y += gap;
  };
  pdf.setTextColor(36, 59, 112);
  write(title, 20, "bold", 0, 4);
  pdf.setTextColor(110, 110, 130);
  for (const m of meta) write(m, 9, "normal", 0, 1);
  y += 8;
  pdf.setTextColor(30, 30, 40);
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, "text/html");
  const walk = (el: Element, indent = 0) => {
    for (const node of Array.from(el.children)) {
      const tag = node.tagName.toLowerCase();
      const txt = (node.textContent ?? "").replace(/\s+/g, " ").trim();
      if (/^h[1-6]$/.test(tag)) write(txt, [0, 17, 15, 13, 12, 11, 11][Number(tag[1])] ?? 12, "bold", indent, 4);
      else if (tag === "p") write(txt, 11, "normal", indent);
      else if (tag === "blockquote") write("« " + txt + " »", 11, "italic", indent + 14);
      else if (tag === "ul" || tag === "ol") {
        Array.from(node.children).forEach((li, i) => {
          const own = Array.from(li.childNodes)
            .filter((n) => !(n instanceof Element && /^(ul|ol)$/i.test(n.tagName)))
            .map((n) => n.textContent ?? "")
            .join(" ")
            .replace(/\s+/g, " ")
            .trim();
          write(`${tag === "ol" ? `${i + 1}.` : "•"} ${own}`, 11, "normal", indent + 12, 2);
          Array.from(li.children).forEach((c) => /^(ul|ol)$/i.test(c.tagName) && walk({ children: [c] } as unknown as Element, indent + 24));
        });
        y += 4;
      } else if (tag === "table") {
        Array.from(node.querySelectorAll("tr")).forEach((tr) => {
          const cells = Array.from(tr.children).map((c) => (c.textContent ?? "").trim());
          write(cells.join("  |  "), 10, tr.querySelector("th") ? "bold" : "normal", indent, 2);
        });
        y += 6;
      } else if (tag === "img") {
        const src = node.getAttribute("src") ?? "";
        if (src.startsWith("data:image/")) {
          try {
            const props = pdf.getImageProperties(src);
            const w = Math.min(W - M * 2, props.width);
            const h = (props.height * w) / props.width;
            ensure(h);
            pdf.addImage(src, M, y, w, h);
            y += h + 8;
          } catch {
            write("[image]", 10, "italic");
          }
        }
      } else if (node.children.length) walk(node, indent);
      else write(txt, 11, "normal", indent);
      if (tag === "p" || tag === "div") node.querySelectorAll("img").forEach((img) => walk({ children: [img] } as unknown as Element, indent));
    }
  };
  walk(doc.body.firstElementChild ?? doc.body);
  const pages = pdf.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    pdf.setPage(i);
    pdf.setFontSize(8);
    pdf.setTextColor(150);
    pdf.text(`Campus Companion — ${i}/${pages}`, W / 2, H - 20, { align: "center" });
  }
  pdf.save(filename ?? `${slug(title)}.pdf`);
}

const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c);
/** Faithful layout: opens the content in a print window styled for A4; the browser's "Save as PDF" keeps the exact formatting. */
export function printLayout(title: string, meta: string[], html: string) {
  const w = window.open("", "_blank");
  if (!w) throw new Error("Autorise les fenêtres pop-up pour imprimer.");
  w.document.write(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>${esc(title)}</title><style>
@page{size:A4;margin:18mm 16mm}
body{font-family:Georgia,"Times New Roman",serif;color:#1e1e28;line-height:1.55;font-size:11.5pt;max-width:780px;margin:24px auto;padding:0 16px}
h1{font-size:22pt;color:#243b70;margin:0 0 4px}h2{font-size:15pt;color:#243b70;border-bottom:1px solid #d8dbe8;padding-bottom:3px;margin-top:22px}h3{font-size:13pt;margin-top:16px}
.meta{color:#6e6e82;font-size:9pt;margin:0 0 18px;padding:0;list-style:none}
blockquote{border-left:3px solid #829bd0;margin:10px 0;padding:4px 12px;color:#444;font-style:italic;background:#f5f6fb}
table{border-collapse:collapse;width:100%;margin:10px 0}th,td{border:1px solid #cfd3e2;padding:5px 8px;text-align:left;vertical-align:top}th{background:#eef0f8}
img{max-width:100%;height:auto;break-inside:avoid}code,pre{font-family:ui-monospace,monospace;background:#f3f3f7;border-radius:4px}pre{padding:8px;white-space:pre-wrap}
mark{background:#fde68a}ul[data-type=taskList]{list-style:none;padding-left:4px}h1,h2,h3{break-after:avoid}
@media print{body{margin:0;max-width:none}}
</style></head><body><h1>${esc(title)}</h1><ul class="meta">${meta.map((m) => `<li>${esc(m)}</li>`).join("")}</ul>${html}<script>window.onload=()=>{setTimeout(()=>window.print(),300)}<\/script></body></html>`);
  w.document.close();
}
