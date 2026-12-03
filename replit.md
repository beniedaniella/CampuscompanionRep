# Campus Companion

Application universitaire hors connexion pour organiser les cours, les révisions, les examens, les travaux et les ressources pédagogiques.

## Run & Operate

- `pnpm --filter @workspace/campus-companion run dev` — lancer l'application Vite.
- `pnpm --filter @workspace/campus-companion run build` — vérifier TypeScript, générer le site statique et valider le précache PWA.
- `pnpm --filter @workspace/campus-companion run lint` — lancer ESLint.
- `pnpm --filter @workspace/campus-companion run test` — lancer Vitest.
- Aucun secret ni service externe n'est requis pour les fonctions principales.

## Stack

- React, TypeScript et Vite; TanStack Router en mode SPA.
- Dexie/IndexedDB pour les données locales.
- Tiptap pour les contenus de chapitre.
- `vite-plugin-pwa` et Workbox pour l'installation et le précache hors connexion.

## Where things live

- `artifacts/campus-companion/src/routes/` — pages de l'application.
- `artifacts/campus-companion/src/lib/db.ts` — schéma Dexie et migrations.
- `artifacts/campus-companion/src/lib/backup.ts` — sauvegarde et restauration.
- `artifacts/campus-companion/src/styles.css` — thèmes et contrastes.
- `artifacts/campus-companion/src/test/` — tests automatisés.
- `artifacts/campus-companion/scripts/` — contrôle du build statique.

## Architecture decisions

- Les données de base restent locales; aucune API n'est nécessaire pour les parcours essentiels.
- Toute évolution du schéma IndexedDB doit ajouter une version Dexie et une migration, jamais recréer la base.
- Les pages de rubriques sont produites comme shells statiques; les routes paramétrées s'appuient sur le fallback SPA.
- Le service worker ne touche pas à IndexedDB pendant les mises à jour.
- Google Drive reste explicitement non configuré jusqu'à l'ajout d'une vraie autorisation OAuth.

## Product

Les rubriques principales incluent les cours et chapitres, l'agenda et les examens, les travaux, les révisions espacées, l'Académie, la bibliothèque, les statistiques, les notes et les paramètres. Les exports et la restauration sont locaux.

## Gotchas

- Le service worker n'est activé que dans les builds de production; le preview de développement ne démontre pas le mode avion.
- Pour publier sous un sous-chemin GitHub Pages, définir `BASE_PATH=/nom-du-depot/` au moment du build.
- Les données du navigateur ne sont pas incluses dans le build; l'utilisateur doit exporter régulièrement ses sauvegardes.
