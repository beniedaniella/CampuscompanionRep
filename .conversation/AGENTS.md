<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Campus Companion — architecture rules

- All app data lives in IndexedDB via Dexie (`src/lib/db.ts`, db name `campus-companion-v2`); no server data. Why: offline-first, local-only spec.
- Schema changes add a new `db.version(n)` with an upgrade; never edit or delete an existing version. Why: user data must survive app updates.
- The UI renders only after `Bootstrap` opens the DB (client-only gate in `__root.tsx`). Why: Dexie/IndexedDB do not exist during SSR.
- Spaced repetition logic stays pure in `src/lib/srs.ts` and is covered by `src/test/srs.test.ts`. Why: core rule, must be testable.
- Backups: `BACKUP_FORMAT`/`BACKUP_VERSION` in `src/lib/backup.ts`; restores run in one Dexie transaction and replace mode makes a safety backup first. Why: never lose data on a failed restore.
- v1 (HTML app) backups/IndexedDB are converted by `src/lib/legacy.ts`; keep it working. Why: migration path from the first version.
- Service worker only via vite-plugin-pwa + guarded `src/lib/pwa.ts`; never register in dev/preview. Why: stale caches in Lovable preview.
- Client libraries are listed in `optimizeDeps.include` (vite.config.ts). Why: mid-session re-optimization caused duplicate React ("Invalid hook call").
- Learning methods content lives in `src/data/methods/*`; only real, verifiable references in `REF`. Why: spec forbids invented references.
- Colors are theme tokens in `src/styles.css` (`[data-theme]` + `.dark`), generated from the spec palettes. Why: three selectable themes.
