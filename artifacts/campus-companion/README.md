# Campus Companion

Campus Companion organise les cours, chapitres, révisions, examens, travaux et
ressources pédagogiques dans une application en français, avec stockage local
et fonctionnement hors connexion après le premier chargement.

## Installation et développement

Le projet est un paquet du monorepo pnpm. Depuis la racine du dépôt :

```sh
pnpm install
pnpm --filter @workspace/campus-companion dev
```

Les données sont conservées dans IndexedDB via Dexie. Aucun serveur ni compte
externe n'est requis pour les fonctionnalités principales.

## Vérifications

Depuis la racine :

```sh
pnpm --filter @workspace/campus-companion build
pnpm --filter @workspace/campus-companion lint
pnpm --filter @workspace/campus-companion typecheck
pnpm --filter @workspace/campus-companion test
```

Le build vérifie aussi les pages statiques, le manifeste, les icônes et la liste
de précache du service worker.

## Build et déploiement statiques

```sh
pnpm --filter @workspace/campus-companion build:static
```

Le dossier à publier est `artifacts/campus-companion/dist`. Le build fournit
`index.html`, `404.html`, une page d'entrée pour chaque rubrique et une règle
Netlify dans `_redirects`. Les chemins d'application sont traités côté client;
les fichiers utilisateurs et les données IndexedDB ne sont pas inclus dans le
build.

- **Netlify** : commande `pnpm --filter @workspace/campus-companion build:static`,
  dossier publié `artifacts/campus-companion/dist`.
- **GitHub Pages** : définir le préfixe du dépôt au build, par exemple
  `BASE_PATH=/mon-depot/ pnpm --filter @workspace/campus-companion build:static`.
  `404.html` charge l'application pour les sous-routes qui ne correspondent pas
  à un fichier publié.

L'installation PWA et le service worker exigent un contexte HTTPS (ou localhost
en développement). Après la première ouverture, attendre que le navigateur ait
terminé l'installation du service worker avant de couper la connexion. Le
service worker précache le shell et les routes, puis sert `index.html` comme
solution de repli pour la navigation.

## Structure

- `src/routes/` : accueil, agenda/examens, cours/chapitres, travaux, révisions,
  académie, bibliothèque, statistiques/notes et paramètres.
- `src/components/cc/` : navigation, recherche globale, éditeur et composants
  métier.
- `src/lib/db.ts` : schéma Dexie et migrations versionnées.
- `src/lib/backup.ts` et `src/lib/legacy.ts` : export, aperçu, restauration et
  compatibilité des sauvegardes.
- `src/data/methods/` : fiches et références de l'Académie.
- `src/styles.css` : thèmes, palettes et règles d'accessibilité.
- `src/test/` : tests du schéma, des révisions, des sauvegardes, des méthodes et
  des contrastes.
- `scripts/verify-static-build.mjs` : vérifications après génération du site.

## Stockage, mises à jour et limites

La base Dexie existante est conservée et versionnée; ses évolutions passent par
une migration incrémentale. La mise à jour du service worker ne supprime pas
IndexedDB. Les pièces jointes sont intégrées à l'export ZIP; les sauvegardes
JSON et CSV sont aussi disponibles dans Paramètres.

La connexion Google Drive est volontairement indiquée comme non configurée :
aucune connexion OAuth n'est simulée et aucune donnée n'est envoyée. Les
notifications et l'installation Android dépendent du navigateur; l'installation
sur un téléphone Android réel doit encore être vérifiée sur l'appareil cible.
