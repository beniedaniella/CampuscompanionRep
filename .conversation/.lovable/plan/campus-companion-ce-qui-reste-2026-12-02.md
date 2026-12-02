# Campus Companion — ce qui reste

## Non finalisé (à construire)
1. Page « Notes d'examen » : saisie des notes par examen/matière, moyenne pondérée (coefficients), affichage dans Statistiques. Le modèle de données existe déjà, l'écran manque.
2. Événements récurrents : modifier « cette occurrence seulement » ou « toute la série » (aujourd'hui, une modification change toute la série ; on peut seulement annuler une occurrence).
3. Export PDF plus soigné : mise en page propre des fiches de chapitre (titres, listes, images) au lieu du rendu simple actuel.

## Limites qui ne dépendent pas du code
4. Rappels : ils ne fonctionnent que quand l'application est ouverte. Des rappels avec l'appli fermée demanderaient un serveur d'envoi, ce qui va contre le choix « tout en local ».
5. Google Drive : demande vos propres identifiants Google. Sans eux, la sauvegarde reste en fichiers JSON/ZIP.
6. Installation Android et conservation des données après une mise à jour : à vérifier sur la version publiée (impossible dans l'aperçu).

## Ordre proposé
1 → 2 → 3, puis publication et test sur votre téléphone (point 6).

## Détails techniques
- Notes : nouvelle route `/notes`, table Dexie existante, calcul de moyenne pur dans `src/lib/grades.ts` avec test.
- Récurrence : exceptions par occurrence (date de remplacement) stockées sur l'événement, sans nouvelle version de schéma si le champ existe, sinon `db.version(n+1)`.
- PDF : rendu HTML → impression navigateur avec feuille de style dédiée.
