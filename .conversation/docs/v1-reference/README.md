# Campus Companion — Mon université organisée

Application web progressive (PWA) en français, pensée pour Android et le fonctionnement hors connexion.

## Lancer rapidement

**Option 1 — test local simple**
- Décompresser le ZIP.
- Ouvrir `index.html` dans un navigateur récent.
- Les fonctions de stockage utilisent IndexedDB. Selon le navigateur, le mode `file://` peut limiter le service worker et l'installation PWA.

**Option 2 — PWA complète (recommandée)**
- Publier le contenu du dossier sur un hébergement HTTPS statique (par exemple Cloudflare Pages ou GitHub Pages).
- Ouvrir l'adresse HTTPS sur Android avec Chrome.
- Utiliser le menu du navigateur puis « Installer l'application » ou « Ajouter à l'écran d'accueil ».
- Ouvrir une fois l'application en ligne pour mettre en cache ses ressources, puis tester le mode avion.

## Contenu
- `index.html` : application complète.
- `manifest.webmanifest` : configuration PWA.
- `sw.js` : cache des ressources pour l'accès hors ligne.
- `icons/` : icônes de l'application.

## Données
Les données structurées sont enregistrées dans IndexedDB sur l'appareil. Utiliser Paramètres → Exporter JSON pour sauvegarder les données. Conserver plusieurs copies de sauvegarde dans un emplacement sûr.

## Limites de cette version
- La synchronisation Google Drive n'est pas connectée.
- Les pièces jointes binaires, les exports ZIP/PDF/CSV avancés, les notifications programmées et un calendrier mensuel complet ne sont pas encore inclus.
- Les fiches de l'Académie sont des contenus de démarrage ; elles ne remplacent pas un cours scientifique vérifié.
- Le système de répétition espacée est adaptatif mais volontairement simple, et non un moteur FSRS.
- Une PWA installable doit être servie en HTTPS (ou localhost). Ouvrir directement le fichier HTML ne suffit pas pour activer toutes les capacités PWA.

## Confidentialité
Les données restent dans le stockage local du navigateur. Ne pas saisir de données identifiantes de patients ni d'informations médicales confidentielles.
