# Point de reprise — travaux récents (6 décembre 2026)

Ce document rassemble les décisions et travaux techniques retrouvés. Il ne contient ni dossier individuel, ni export métier, ni identifiant réel, ni secret. Il distingue le code intégré, les propositions GitHub, les besoins reconstitués à partir des échanges de travail et les éléments locaux non récupérés.

## 1. Référence et état du dépôt

- Branche de référence : `main`, commit `0c190049cae40041204bdafb8ddeed16fae21a5e` au moment de ce relevé.
- [PR #96](https://github.com/So1968/OUTIL-PARCOURS-INSERTION/pull/96) : rangement documentaire intégré le 6 décembre ; voir [l'index](INDEX.md) et le [README](../README.md).
- [PR #70](https://github.com/So1968/OUTIL-PARCOURS-INSERTION/pull/70), intégrée : entretiens datés et suites à donner confirmées, avec protection contre les doublons.
- Les PR #59–66 et #68–70 couvrent notamment les synthèses versionnées, la continuité, le bureau Focus, les tâches, la relation d'aide réservée et les entretiens. Se reporter à l'index pour les contrats détaillés.
- La confidentialité est obligatoire quelle que soit la visibilité du dépôt GitHub. La présence d'un prototype ou de tests ne vaut pas autorisation de traitement des dossiers réels.

## 2. Travaux du 1er et du 2 décembre : suivi du parcours Insertis

[PR #94 — fiche bilan du parcours et prochain présentiel](https://github.com/So1968/OUTIL-PARCOURS-INSERTION/pull/94) : ouverte en brouillon au 6 décembre, branche `feat/bilan-parcours-insertis`, commit `04b643b6e9ad477beb71435924e93f73bc032734`.

Fichiers recensés dans la proposition :
- `frontend/src/components/BilanParcours.jsx`
- `frontend/src/components/BilanParcours.test.jsx`
- `frontend/src/pages/DossierPersonnePage.jsx`

Selon la description de la PR, la fiche de démonstration comprend les repères Insertis, la prise de relais, un bilan daté (progression, point de vue de la personne, suite, appréciation professionnelle), un journal depuis le relais, une proposition de prochain présentiel et une date convenue distincte. Les intervalles de 10 et 7 semaines sont **des hypothèses paramétrables**, pas des obligations institutionnelles. L'intensité adaptée appelle une appréciation professionnelle du rythme. Ce lot ne couvre pas le mode serveur sécurisé ; son intégration à main et sa recette restent à faire.

## 3. Cahier de reprise fonctionnelle — éléments reconstitués, à valider

Objectif : outil opérationnel complémentaire à Insertis ; éviter les ressaisies et conserver la traçabilité dans les outils institutionnels. Aucun connecteur ni accès de service à Insertis n'est supposé autorisé. Exploiter uniquement des requêtes/exportations manuelles autorisées dans l'environnement professionnel approuvé.

### A. Import et rapprochement
- Sélection manuelle de CSV ; aperçu des colonnes et contrôles avant validation.
- Distinguer identité technique du dossier, parcours, date de début du parcours, date de début du référent courant, intensité, date de début de l'intensité, historique d'entretiens et source/date de l'import.
- Définir les correspondances à partir d'en-têtes et de jeux strictement fictifs, sans inventer de champ ni supposer qu'il existe dans tous les exports.
- Rejeter ou signaler les dates incohérentes, doublons, colonnes manquantes et identifiants ambigus.
- Préserver les actions et informations déjà saisies lors d'un réimport ; aucune écriture destructive silencieuse.
- Vérifier les règles de normalisation des identifiants avec des tests fictifs ; ne pas fusionner deux dossiers différents sur une ressemblance.

### B. Écran « Suivi des parcours »
- File active : type, intensité, date de relais, dernier entretien réalisé, bilan et prochaines échéances, prochaine action et statut.
- Filtrer par parcours, intensité, urgence et statut ; distinguer information absente, à vérifier, proposée, convenue et réalisée.
- Historique depuis la prise de relais ; ne pas attribuer à la référente les entretiens antérieurs.
- Bilan de parcours : situation, freins/ressources, projet, attentes, appréciation professionnelle, plan d'action en phases, vigilance.
- Distinguer les faits déclarés, les faits documentés et les hypothèses ; conserver les dates et les sources utiles.
- Les échéances institutionnelles (bilan, réévaluation, autres jalons) ne sont activées qu'après validation du référentiel et de la convention applicables ; aucune date réglementaire inventée.

### C. Continuité et écrit professionnel
- Préparer une synthèse unique réutilisable dans Insertis et Mon Suivi Social, avec validation humaine avant copie.
- Respecter la séparation des notes partagées, des informations réservées et de la vue personne.
- Toute proposition d'action, de rendez-vous ou de réévaluation reste à confirmer ; ne jamais déduire automatiquement une sanction, une aptitude ou une orientation.
- Préserver les tâches et les historiques existants ; aucune écriture automatique vers les services externes.

### D. Sauvegarde et recette
- Les sauvegardes/restaurations d'essai ne contiennent que des données fictives.
- Avant déploiement réel : validation organisationnelle, habilitations, hébergement, règles de conservation, sécurité des sauvegardes et procédure de restauration.
- Tester l'import initial, le réimport, les champs manquants, les erreurs, le refus d'accès, les historiques et la restauration.
- Ne pas annoncer une réussite si la sauvegarde, l'écriture ou la copie dans le presse-papiers échoue.

## 4. Correctifs à vérifier et reproduire avant intégration

Constats de revue statique du commit de référence (6 décembre), à reproduire par des tests fictifs avant correction :
1. Réimport CSV dont le numéro de dossier ne diffère que par la casse : une action existante peut être masquée. Reproduire sur identifiants fictifs ; préserver les actions ou signaler le conflit.
2. Sauvegarde TNS : message de réussite possible malgré échec de sauvegarde. Tester le chemin d'erreur et l'absence de faux succès.
3. Copie : message de réussite possible malgré refus du presse-papiers. Tester l'échec réel de l'API et afficher un message approprié.

4. Stockage indisponible : `storage.js` retourne parfois `true` quand `getStorage()` est nul. Tester écriture et suppression sans stockage accessible.
5. Recalcul global de la file : `PilotageActionsPage.jsx` reconstruit les actions à partir des valeurs par défaut après confirmation ; protéger les décisions professionnelles, les échéances et les statuts existants.
6. Remise à zéro TNS : `TnsFicheMinutePage.jsx` ne vérifie pas le résultat de la suppression locale avant d'afficher la confirmation.
7. Encodage CSV : `PilotageActionsPage.jsx` impose Windows-1252 ; tester UTF-8, BOM, accents et rejet propre des fichiers illisibles.

Les cinq workflows GitHub du commit de référence ont réussi : [qualité](https://github.com/So1968/OUTIL-PARCOURS-INSERTION/actions/runs/47695867502), [backend](https://github.com/So1968/OUTIL-PARCOURS-INSERTION/actions/runs/47695867501), [restauration PostgreSQL](https://github.com/So1968/OUTIL-PARCOURS-INSERTION/actions/runs/47695867549), [CodeQL](https://github.com/So1968/OUTIL-PARCOURS-INSERTION/actions/runs/47695867527), [confidentialité](https://github.com/So1968/OUTIL-PARCOURS-INSERTION/actions/runs/47695867497). Ces succès ne valent pas reproduction des anomalies ni recette de production. Aucun test n'a été exécuté localement pendant cette revue.

## 5. Travaux GitHub non intégrés : ne pas fusionner en bloc

Au relevé initial, 33 PR ouvertes :
- #94 : bilan de parcours (priorité fonctionnelle).
- #72 : analyse des branches historiques.
- #73–74 : contrats et simulateur d'orchestration sans connexions externes actives.
- #75 : cadrage IA sociale.
- #76–91 : chaîne de prototypes fictifs et expérimentations locales ; les PR sont empilées avec des bases intermédiaires. Ne pas les fusionner toutes directement vers main. Revoir séparément le besoin, les dépendances, la confidentialité, l'activation par défaut et la recette.
- #28, #29, #31–34, #36, #49–51, #93, #95 : mises à jour de dépendances/outillage ; traiter individuellement selon compatibilité, vulnérabilités et résultats des tests.

## 6. Éléments locaux à récupérer, pas encore transférés

Une sauvegarde de travail du 2 décembre a été mentionnée dans les échanges ; ses octets ne sont pas accessibles lors de cette consolidation. Inventaire annoncé :
- `00_LIRE_EN_PREMIER.txt`
- `01_Dossier_pilote.md`
- `02_Evolutions_logiciel.md`
- `03_Maquette_site.html`
- `04_Reprendre_le_travail.txt`

Reprendre les fichiers sur le poste de développement local ou depuis la sauvegarde d'origine. Examiner leur contenu avant transfert : ne pas publier le dossier pilote, les exports CSV, les coordonnées, les historiques individuels ni les autres données personnelles, même dans une branche ou dans un historique Git. Extraire uniquement les spécifications génériques et le code nettoyé, après comparaison avec les fichiers déjà présents. Les exports examinés lors des travaux précédents ne sont pas ajoutés à ce dépôt.

## 7. Ordre de reprise proposé

1. Conserver main comme référence ; intégrer les présentes notes après revue documentaire.
2. Reprendre la PR #94, comparer à main, revoir les critères métier et l'isolement démonstration/serveur.
3. Corriger les sept défauts signalés et ajouter les tests de non-régression.
4. Récupérer les sources locales non publiées, contrôler la confidentialité, comparer et intégrer en petites PR.
5. Formaliser les règles d'import et d'échéances, puis implémenter l'écran de suivi dans le mode approprié.
6. Revoir séparément les prototypes IA/orchestration et les mises à jour de dépendances.

Critère de clôture : chaque besoin a une source et un statut, chaque modification de code a des tests exécutés et une revue, chaque branche utile est intégrée ou explicitement conservée, aucun dossier réel n'entre dans Git. Ce document est une consolidation documentaire, pas une livraison de logiciel ni une autorisation de mise en production.
