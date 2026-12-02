# Mindful Study Atlas

Le projet joint est une première version fonctionnelle de Campus Companion

(HTML/JavaScript, PWA, IndexedDB). Conserve-la comme référence fonctionnelle

et ne supprime aucune fonctionnalité existante.



Reconstruis-la en React + TypeScript + Vite + Tailwind + Dexie.js, avec

vite-plugin-pwa pour le mode hors connexion, en suivant intégralement le

cahier des charges ci-dessous. Reprends les données et la logique de

répétition espacée déjà présentes, et prévois une migration depuis

l'ancienne sauvegarde JSON.



Avant de me dire que c'est terminé :

- lance l'application, corrige les erreurs de build et de console ;

- teste chaque point de la section « Tests et qualité » ;

- indique clairement ce qui n'est pas finalisé.



Ne remplace aucune fonctionnalité par une maquette.



CAHIER DES CHARGES :

PROMPT MAÎTRE — CAMPUS COMPANION



Mon université organisée



Tu es un ingénieur logiciel senior, architecte d'applications web, développeur full-stack et designer UI/UX spécialisé dans les applications éducatives.



Ta mission est de concevoir et de développer Campus Companion — Mon université organisée, une application complète de gestion des études universitaires, destinée initialement à un usage personnel sur Android.



Je ne veux pas une simple maquette, une landing page, un prototype visuel ou une démonstration avec des boutons inactifs.



Je veux une véritable application fonctionnelle, avec toutes les fonctionnalités décrites dans ce cahier des charges, une navigation opérationnelle, une base de données persistante, une interface soignée et un fonctionnement hors connexion.



CONSIGNE FONDAMENTALE : CONSTRUIS L'APPLICATION COMPLÈTE DIRECTEMENT.



Ne me propose pas un plan de développement par phases. Ne te limite pas à construire la première partie. Ne remplace pas les fonctionnalités demandées par des exemples fictifs ou des boutons décoratifs. Implémente toutes les parties dans le même projet dès cette demande, en privilégiant une architecture cohérente et maintenable.



Si certaines fonctionnalités nécessitent une intégration externe ou une autorisation particulière, construis leur interface, leur logique disponible et leur gestion des limitations, sans prétendre qu'une intégration non configurée fonctionne déjà.



---



1. IDENTITÉ ET OBJECTIF



Nom : Campus Companion.



Slogan : Mon université organisée.



Langue principale : français.



Public cible : étudiants universitaires, avec une première utilisation personnelle par une étudiante en médecine.



Objectif général :



Créer un environnement numérique centralisé qui permette de gérer les cours, les matières, les chapitres, les travaux universitaires, les examens, les révisions, les ressources pédagogiques, les méthodes d'apprentissage et la progression académique.



L'application doit aider l'étudiant à :



- Organiser ses études.

- Gérer son emploi du temps.

- Enregistrer ses cours et leurs contenus complets.

- Suivre les chapitres étudiés et leur niveau de maîtrise.

- Savoir quelles leçons réviser et à quel moment.

- Appliquer des méthodes efficaces de compréhension et de mémorisation.

- Préparer ses examens et ses exercices.

- Gérer ses devoirs et ses projets.

- Centraliser ses documents.

- Mesurer ses progrès.



L'application doit être suffisamment flexible pour s'adapter à différentes filières universitaires, et pas uniquement à la médecine.



2. EXIGENCES TECHNIQUES



Construire une application web progressive (PWA), responsive et mobile-first, particulièrement adaptée aux smartphones Android.



Technologies souhaitées :



- React.

- TypeScript.

- Vite.

- Tailwind CSS.

- Une bibliothèque de composants cohérente.

- React Router.

- IndexedDB pour les données locales, avec Dexie.js recommandé.

- Service Worker pour le fonctionnement hors connexion.

- Manifest PWA pour l'installation.

- Une solution fiable d'édition de texte riche.

- Une bibliothèque adaptée à l'export PDF et ZIP.



Architecture souhaitée : Offline-First.



Les fonctionnalités essentielles doivent fonctionner sans connexion Internet.



Ne pas imposer Firebase, Supabase, un serveur ou une API payante pour les fonctionnalités de base.



Le stockage principal doit être local sur l'appareil.



Les données doivent survivre à la fermeture du navigateur, au redémarrage du téléphone et à la réouverture de l'application.



Prévoir une architecture extensible.



3. NAVIGATION PRINCIPALE



Créer les rubriques suivantes :



1. Accueil.

2. Agenda.

3. Mes cours.

4. Travaux.

5. Révisions.

6. Académie d'apprentissage.

7. Bibliothèque.

8. Statistiques.

9. Paramètres.



Sur mobile, utiliser une navigation inférieure claire et ergonomique, avec les rubriques essentielles et un accès aux autres sections.



Sur ordinateur, proposer une barre latérale.



Chaque page doit être accessible et fonctionnelle.



4. ACCUEIL — TABLEAU DE BORD



Créer un tableau de bord personnalisé affichant :



- La date du jour.

- Un message de bienvenue.

- L'état de connexion : en ligne ou hors connexion.

- Les cours du jour.

- Les travaux à terminer.

- Les échéances proches.

- Les examens à venir.

- Les révisions dues aujourd'hui.

- Les révisions en retard.

- Les prochaines révisions.

- Les chapitres récemment étudiés.

- Les raccourcis vers les actions importantes.

- Une vue synthétique de la progression académique.



Créer une section particulièrement visible intitulée :



« Mes révisions du jour ».



Elle doit afficher les chapitres à réviser, leur matière, leur niveau de priorité et leur retard éventuel.



Créer également une section :



« Nouveaux apprentissages ».



Elle permet de consulter les chapitres que l'étudiant souhaite commencer, mais doit tenir compte des révisions déjà dues.



Ne pas cacher les révisions derrière les nouveaux cours.



5. AGENDA



Créer un agenda avec trois vues :



- Jour.

- Semaine.

- Mois.



Permettre de créer, modifier, supprimer et consulter :



- Cours magistraux.

- Travaux pratiques.

- Stages.

- Conférences.

- Formations.

- Examens.

- Interrogations.

- Rendez-vous universitaires.

- Autres événements.



Chaque événement doit pouvoir contenir :



- Titre.

- Description.

- Date.

- Heure de début et de fin.

- Lieu.

- Matière associée.

- Enseignant ou responsable.

- Type d'événement.

- Couleur.

- Récurrence.

- Rappels.

- Notes.



Prévoir la gestion des événements annulés ou modifiés.



Les rappels doivent être configurables. Signaler clairement les limitations éventuelles des notifications sur les navigateurs mobiles.



6. MES COURS



Créer un système d'organisation hiérarchique :



Université → Faculté → Département → Année académique → Niveau → Semestre → Matière → Chapitre → Sous-chapitre.



L'utilisateur doit pouvoir personnaliser cette structure.



6.1 Gestion des matières



Chaque matière doit comporter :



- Nom.

- Code facultatif.

- Description.

- Enseignant.

- Semestre.

- Niveau.

- Volume horaire facultatif.

- Couleur.

- Liste des chapitres.

- Documents associés.

- Progression.



6.2 Gestion des chapitres



Chaque chapitre doit avoir une véritable fiche pédagogique modifiable.



Informations :



- Titre.

- Matière.

- Description.

- Objectifs d'apprentissage.

- Difficulté.

- Priorité.

- Statut d'étude.

- Date de première étude.

- Date de dernière révision.

- Prochaine révision.

- Niveau de maîtrise.

- Temps consacré.

- Notes personnelles.

- Questions non comprises.

- Documents associés.



Statuts distincts :



- Non commencé.

- En cours d'étude.

- Étudié.

- À réviser.

- Compris.

- Maîtrisé.



Ne pas confondre un chapitre lu avec un chapitre maîtrisé.



6.3 Éditeur de contenu des chapitres



C'est une fonctionnalité essentielle.



L'utilisateur doit pouvoir enregistrer le contenu intégral de chaque chapitre directement dans l'application.



Créer un éditeur riche permettant :



- Titres et sous-titres.

- Paragraphes.

- Gras et italique.

- Listes numérotées et à puces.

- Tableaux.

- Citations.

- Liens.

- Images.

- Pièces jointes.

- Notes personnelles.

- Références bibliographiques.

- Sections et sous-sections.



Le contenu doit être enregistré automatiquement dans IndexedDB.



Afficher clairement l'état de sauvegarde : enregistrement, enregistré ou erreur.



Permettre de modifier le contenu hors connexion.



Prévoir une recherche dans le contenu des chapitres.



Permettre l'export individuel d'un chapitre en PDF ou Markdown.



Les pièces jointes doivent être intégrées aux sauvegardes complètes.



7. RÉPÉTITION ESPACÉE ET GESTION INTELLIGENTE DES RÉVISIONS



Cette fonctionnalité est fondamentale et doit être réellement implémentée, pas seulement représentée dans l'interface.



Créer un système de répétition espacée intégré à l'ensemble de l'application.



Il doit être relié directement aux matières et aux chapitres de « Mes cours ».



7.1 Principe



Lorsqu'un étudiant termine l'étude d'un chapitre, il peut lancer une séance de rappel ou de révision et évaluer sa maîtrise.



Le système programme automatiquement la prochaine révision.



Utiliser un système d'intervalles adaptatifs.



Exemple de calendrier initial configurable :



- Jour 1.

- Jour 3.

- Jour 7.

- Jour 14.

- Jour 30.

- Puis des intervalles plus longs selon les résultats.



Ces intervalles ne doivent pas être fixes pour tous les chapitres.



7.2 Évaluation après révision



Après chaque séance, demander à l'utilisateur d'évaluer son résultat :



- Échec ou oubli important.

- Difficulté importante.

- Réponse partiellement correcte.

- Bonne restitution.

- Maîtrise excellente.



Adapter l'intervalle suivant à cette évaluation.



Un chapitre mal maîtrisé doit revenir plus rapidement.



Un chapitre correctement restitué peut être espacé davantage.



Permettre de modifier manuellement la prochaine date.



7.3 File de révisions



Créer une file de révisions organisée par priorité :



1. Révisions en retard.

2. Révisions dues aujourd'hui.

3. Révisions urgentes liées à un examen proche.

4. Révisions à venir.



Afficher pour chaque chapitre :



- Nom.

- Matière.

- Date de dernière révision.

- Date prévue.

- Retard éventuel.

- Niveau de maîtrise.

- Priorité.



Permettre de commencer directement une séance depuis cette liste.



7.4 Priorisation avant les nouveaux apprentissages



L'application doit aider l'utilisateur à savoir quoi réviser avant de commencer de nouvelles leçons.



Au démarrage de la journée, présenter une vue claire des révisions dues et en retard.



Proposer un ordre de travail intelligent.



Ne pas interdire absolument l'étude d'un nouveau chapitre, mais signaler les révisions prioritaires et permettre à l'utilisateur de décider.



Prévoir une vue :



- Révisions dues.

- Nouveaux chapitres.

- Révisions terminées.

- Chapitres en retard.

- Historique.



7.5 Historique



Conserver chaque séance :



- Chapitre.

- Date.

- Durée.

- Résultat.

- Difficultés.

- Prochaine échéance.

- Notes.



Ne jamais effacer l'historique lorsqu'une date est modifiée.



8. TRAVAUX UNIVERSITAIRES



Créer une rubrique pour gérer :



- Devoirs.

- Exposés.

- Travaux pratiques.

- Rapports.

- Recherches.

- Projets.

- Travaux de groupe.

- Lectures obligatoires.

- TFC et autres travaux académiques.



Chaque travail comprend :



- Titre.

- Description.

- Matière.

- Type.

- Date de création.

- Date limite.

- Priorité.

- Statut.

- Temps estimé.

- Temps réel.

- Notes.

- Documents.

- Membres du groupe si nécessaire.



Créer une checklist d'étapes.



Prévoir les vues liste et Kanban.



9. ACADÉMIE D'APPRENTISSAGE



Créer une véritable bibliothèque pédagogique intitulée :



« Académie d'apprentissage — Apprendre à apprendre ».



Cette rubrique doit expliquer les différentes méthodes d'apprentissage, de compréhension, de mémorisation, de révision, d'exercice et d'organisation.



Ne pas créer une simple liste de noms.



Chaque méthode doit avoir une fiche détaillée.



9.1 Méthodes de compréhension



Inclure notamment :



- Méthode Feynman.

- Lecture active.

- Questionnement actif.

- Méthode des analogies.

- Cartes conceptuelles.

- Décomposition des mécanismes.

- Apprentissage par problèmes.

- Élaboration.



9.2 Méthodes de mémorisation



Inclure :



- Rappel actif.

- Répétition espacée.

- Flashcards.

- Palais mental.

- Mnémoniques.

- Association mentale.

- Chunking.

- Élaboration et liens avec les connaissances antérieures.



9.3 Méthodes de révision



Inclure :



- Révision cumulative.

- Révision distribuée.

- Révision intercalée.

- Révision par questions.

- Révision par restitution.

- Révision ciblée sur les difficultés.

- Révision par fiches et cartes conceptuelles.



9.4 Méthodes d'exercices



Inclure :



- QCM.

- Questions ouvertes.

- Cas cliniques.

- Résolution de problèmes.

- Interprétation de résultats.

- Raisonnement diagnostique.

- Restitution orale.

- Analyse des erreurs.

- Entraînement chronométré.



9.5 Organisation et gestion des études



Inclure :



- Pomodoro.

- Time blocking.

- Matrice d'Eisenhower.

- Planification à rebours.

- Gestion des priorités.

- Objectifs progressifs.

- Métacognition.

- Apprentissage autorégulé.

- Pratique délibérée.



9.6 Fiches pédagogiques obligatoires



Chaque méthode doit présenter :



1. Nom.

2. Catégorie.

3. Définition.

4. Objectif.

5. Principe de fonctionnement.

6. Explication détaillée.

7. Application étape par étape.

8. Exemple concret.

9. Exemple adapté aux études médicales lorsque pertinent.

10. Avantages.

11. Limites.

12. Erreurs fréquentes.

13. Quand utiliser la méthode.

14. Méthodes complémentaires.

15. Exercice d'application.

16. Références scientifiques lorsque disponibles.



Distinguer les techniques soutenues par des données scientifiques solides de celles dont l'efficacité dépend davantage du contexte.



Ne pas inventer de références scientifiques.



9.7 Assistant de choix des méthodes



Créer un assistant qui demande :



- Quel est l'objectif ?

- Quel type de contenu étudies-tu ?

- Quelle est ta difficulté ?

- Combien de temps as-tu ?



Il recommande plusieurs méthodes adaptées et explique comment les utiliser.



Il doit pouvoir proposer un lien vers les chapitres concernés dans « Mes cours ».



Les fiches et les fonctionnalités pédagogiques de base doivent être disponibles hors connexion.



10. BIBLIOTHÈQUE



Créer un espace centralisé pour :



- PDF.

- DOCX.

- XLSX.

- PPTX.

- Images.

- Livres.

- Articles scientifiques.

- Notes.

- Documents de cours.

- Liens Internet.

- Références bibliographiques.



Chaque document possède :



- Titre.

- Auteur.

- Type.

- Matière.

- Chapitre associé.

- Année.

- Source.

- Mots-clés.

- Description.

- Favoris.



Distinguer un fichier réellement enregistré sur l'appareil d'un simple lien vers une ressource externe.



Prévoir recherche, filtres, classement et favoris.



11. STATISTIQUES ET PROGRESSION



Créer un tableau de statistiques avec :



- Nombre de matières.

- Nombre de chapitres.

- Chapitres non commencés.

- Chapitres étudiés.

- Chapitres maîtrisés.

- Révisions réalisées.

- Révisions en retard.

- Temps d'étude.

- Travaux terminés.

- Travaux en retard.

- Progression par matière.

- Évolution dans le temps.



Afficher des graphiques lisibles et des bilans.



Ne jamais présenter ces statistiques comme des notes officielles de l'université.



12. PARAMÈTRES ET PERSONNALISATION



Créer les paramètres suivants :



- Profil étudiant.

- Université.

- Faculté.

- Département.

- Niveau.

- Année académique.

- Semestre.

- Préférences d'affichage.

- Thème.

- Notifications.

- Préférences de révision.

- Sauvegarde.

- Restauration.

- Gestion du stockage.

- Confidentialité.

- Version de l'application.



13. IDENTITÉ VISUELLE — TROIS THÈMES



L'interface doit être particulièrement élégante, douce, moderne, féminine, académique et agréable à utiliser quotidiennement.



Je souhaite un mélange d'esthétique Soft Academia, Lavender Study et Kawaii Pastel.



Créer trois thèmes complets et sélectionnables dans les paramètres.



THÈME 1 : SOFT ACADEMIA



Ambiance élégante, académique et apaisante.



Palette :



- Bleu profond : #243B70.

- Bleu doux : #829BD0.

- Bleu ciel : #D7EFFF.

- Lavande : #E6E6FA.

- Blanc : #FBFCFC.

- Doré beige : #D9B382.



THÈME 2 : LAVENDER STUDY



Ambiance féminine, douce, pastel et raffinée.



Palette :



- Violet profond : #49416D.

- Lavande : #A99BCB.

- Lavande claire : #DCD6F5.

- Bleu ciel : #D7EFFF.

- Blanc rosé : #FAF9FF.

- Beige doux : #C6B8AD.



THÈME 3 : KAWAII PASTEL



Ambiance joyeuse, colorée, mignonne et harmonieuse.



Utiliser une palette comprenant :



- Rose poudré.

- Rose pastel.

- Pêche.

- Jaune beurre.

- Vert menthe.

- Lilas.

- Bleu ciel.

- Blanc crème.



Créer des couleurs cohérentes pour les boutons, cartes, fonds, catégories, badges et graphiques.



Ne pas surcharger l'interface.



Les trois thèmes doivent conserver une excellente lisibilité et des contrastes accessibles.



Prévoir aussi un mode sombre cohérent pour chaque thème, si possible.



Le choix de thème doit être enregistré et conservé après fermeture de l'application.



14. DESIGN UI/UX



Créer une interface :



- Responsive.

- Mobile-first.

- Élégante.

- Intuitive.

- Moderne.

- Douce.

- Très lisible.

- Agréable sur un écran Android.



Utiliser :



- Cartes bien structurées.

- Coins légèrement arrondis.

- Espacements harmonieux.

- Icônes cohérentes.

- Illustrations légères lorsque pertinentes.

- Graphiques élégants.

- Animations discrètes.

- États vides travaillés.

- Messages de confirmation.

- Indicateurs de progression.



Éviter :



- Les écrans surchargés.

- Les textes trop petits.

- Les couleurs trop agressives.

- Les interfaces génériques sans personnalité.

- Les boutons inactifs.

- Les données fictives présentées comme des données réelles.



Prévoir quelques données de démonstration facultatives pour découvrir l'application, avec la possibilité de les supprimer facilement.



15. SAUVEGARDE ET RESTAURATION



La sauvegarde est obligatoire.



Créer :



- Export JSON des données structurées.

- Export ZIP complet contenant les données et les pièces jointes.

- Export CSV des informations tabulaires pertinentes.

- Export PDF de certains contenus.

- Importation et restauration.



Avant une restauration :



- Vérifier le format.

- Vérifier la version.

- Présenter un aperçu.

- Proposer une fusion ou un remplacement.

- Créer une sauvegarde de sécurité avant tout remplacement.



Ne jamais effacer les données existantes si une restauration échoue.



Prévoir une structure compatible avec de futures migrations de données.



La synchronisation Google Drive peut être préparée comme fonctionnalité optionnelle, mais ne pas simuler une connexion fonctionnelle si les autorisations OAuth et les clés nécessaires ne sont pas configurées.



16. DONNÉES ET MODÈLE DE STOCKAGE



Créer une structure de données cohérente comprenant au minimum :



- UserProfile.

- AcademicYears.

- Semesters.

- Subjects.

- Chapters.

- Subchapters.

- Events.

- Exams.

- Tasks.

- TaskSteps.

- StudySessions.

- RevisionSchedules.

- RevisionHistory.

- Flashcards.

- Questions.

- LearningMethods.

- Documents.

- Attachments.

- Grades.

- Notifications.

- Settings.

- Backups.



Chaque élément doit posséder un identifiant unique et des informations de création et de modification.



Garantir la cohérence des relations entre les matières, les chapitres, les révisions, les travaux et les documents.



17. SÉCURITÉ ET CONFIDENTIALITÉ



Les données personnelles et académiques doivent rester locales par défaut.



Ne pas intégrer de suivi publicitaire.



Ne pas collecter inutilement des données personnelles.



Pour une utilisation en médecine, ne jamais stocker de données identifiantes de patients ou d'informations médicales confidentielles dans les notes personnelles de l'application.



Ne pas exposer les clés secrètes dans le code frontend.



18. TESTS ET QUALITÉ



Vérifier concrètement :



- Création et modification d'une matière.

- Création d'un chapitre.

- Enregistrement de son contenu intégral.

- Sauvegarde automatique.

- Fermeture et réouverture de l'application.

- Création d'une séance de révision.

- Calcul de la prochaine révision.

- Modification de la prochaine date.

- Affichage des révisions en retard.

- Priorisation des révisions avant les nouveaux apprentissages.

- Enregistrement d'un résultat de révision.

- Fonctionnement de l'Académie d'apprentissage.

- Création d'un travail.

- Gestion de l'agenda.

- Ajout d'un document.

- Export JSON.

- Export ZIP avec pièces jointes.

- Restauration.

- Changement de thème.

- Fonctionnement hors connexion.

- Installation PWA sur Android.

- Préservation des données après mise à jour.



Ne pas déclarer une fonctionnalité terminée si elle n'a pas été implémentée.



19. LIVRABLE ATTENDU



Je veux obtenir directement :



1. Une application complète et navigable.

2. Toutes les rubriques fonctionnelles.

3. Une base de données locale persistante.

4. Un système de répétition espacée opérationnel.

5. L'Académie d'apprentissage.

6. Les trois thèmes visuels.

7. Le fonctionnement hors connexion.

8. Les outils de sauvegarde et de restauration.

9. Une PWA installable.

10. Un projet organisé et maintenable.



Commence immédiatement la construction complète de Campus Companion.



Ne réponds pas uniquement par une proposition, un plan, un cahier des charges reformulé ou une maquette.



Construis le logiciel, exécute-le, vérifie les erreurs et corrige autant que possible les problèmes détectés.



Si une fonctionnalité ne peut pas être entièrement finalisée sans service externe, indique précisément la limitation et livre tout ce qui peut fonctionner localement.



Résultat attendu : une véritable application universitaire personnelle, élégante, complète, fonctionnelle et installable sur Android.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/69cb7d39-0d91-4d90-ae6a-3bce45bb4dbb).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
