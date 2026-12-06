# Documents de référence du projet ARTAG

## Priorités de lecture

- Pour savoir ce que permet la version intégrée, ouvrir [le guide de `main`](../README.md).
- Pour comprendre l’accompagnement attendu, lire la [boussole du projet](00_BOUSSOLE_PROJET_ARTAG.md), puis le [dossier unique et la notion de parcours](35_DOSSIER_UNIQUE_ET_NOTION_DE_PARCOURS.md).
- Pour préparer un changement, consulter la [règle absolue](00_REGLE_ABSOLUE.md), l’[ordre de travail](23_ORDRE_DE_TRAVAIL.md) et le [plan de développement](48_PLAN_AGENT_DEVELOPPEMENT.md).
- Pour reprendre le chantier actuel, ouvrir le [point de reprise du 6 décembre 2026](69_CONSOLIDATION_TRAVAUX_RECENTS_20261206.md), qui distingue le code intégré, les travaux en attente et les anomalies à corriger.
- Pour les correctifs du 6 décembre, voir [fiabilisation des imports et du stockage](70_FIABILISATION_STOCKAGE_IMPORTS_20261206.md). Pour le bilan de parcours en démonstration, voir [le périmètre et les limites](71_BILAN_PARCOURS_DEMONSTRATION.md).
- Pour dater une décision, ouvrir le [journal d’avancement](avancement.md). L’[état de livraison du 22 octobre 2026](39_ETAT_LIVRAISON_ET_RECETTE.md) est un point historique.

- Pour le suivi transversal des parcours, voir [le tableau de démonstration et ses limites](72_SUIVI_TRANSVERSAL_PARCOURS_DEMONSTRATION.md).

- Pour les travaux de conservation, voir [l'inventaire technique en lecture seule](73_INVENTAIRE_CONSERVATION_RECETTE.md).

- Pour le chiffrement, voir [la brique expérimentale de recette](74_CHIFFREMENT_RECETTE.md).

## Grandes familles documentaires

### Conception et architecture

| Question | Documents |
| --- | --- |
| Quel est le projet ? | [Identité](00_IDENTITE_PROJET.md) · [Vision générale](01_VISION_GENERALE.md) · [Brief de conception](reference/PROJECT_BRIEF_CODEX.md) · [Prompt global de référence](../PROMPT_GLOBAL_FINAL_POUR_CODEX.md) |
| Comment se structure l’application ? | [Architecture globale](02_ARCHITECTURE_GLOBALE.md) · [Architecture applicative](27_ARCHITECTURE_APPLICATIVE.md) · [Stabilisation de l’architecture](34_STABILISATION_ARCHITECTURE_APPLICATION.md) |
| Quelles sont les cibles techniques ? | [Arborescence cible](reference/ARCHITECTURE_CIBLE.md) · [Modèles de données](reference/MODELES_DONNEES_CIBLES.md) · [Types métier](reference/TYPES_METIER_CIBLES.md) |
| Comment conduire le chantier ? | [Feuille de route](reference/ROADMAP_TECHNIQUE.md) · [Stack recommandée](reference/STACK_RECOMMANDEE.md) · [Éléments à conserver](reference/ELEMENTS_CHANTIER_CODE.md) |
| Quels principes guident l’interface ? | [Plan ergonomique](01_PLAN_ERGONOMIE_ORDRE_APPLICATION.md) · [Palette et interface](20_PALETTE_ET_UI.md) · [Interdits](21_INTERDITS.md) · [Assets et noms](22_ASSETS_ET_NOMS.md) |

### Accompagnement, dossier et pilotage

| Sujet | Spécifications métier |
| --- | --- |
| Entrée et ouverture du dossier | [Accueil](04_ACCUEIL.md) · [Dossier ouvert](05_DOSSIER_OUVERT.md) · [Dossier unique de parcours](31_DOSSIER_UNIQUE_PARCOURS.md) |
| Repères de la personne | [Bloc identité](06_BLOC_IDENTITE.md) · [Socle autonomie](07_SOCLE_AUTONOMIE.md) |
| Écrits et espaces de travail | [Synthèse courte](08_SYNTHESE_COURTE.md) · [Note de continuité](09_NOTE_CONTINUITE.md) · [Bloc professionnel et relation d’aide](10_BLOC_PRO_RELATION_AIDE.md) |
| Choix des modules | [Tronc commun et modules](33_STRUCTURE_TRONC_COMMUN_ET_MODULES.md) · [Logique d’ouverture](11_LOGIQUE_OUVERTURE_MODULES.md) · [Principaux](14_MODULES_PRINCIPAUX.md) · [Secondaires](15_MODULES_SECONDAIRES.md) |
| Appui TNS et suivi quotidien | [Ergonomie TNS et dossier](32_OPTIMISATION_ERGONOMIQUE_TNS_ET_DOSSIER.md) · [Hub documentaire](29_HUB_DOCUMENTAIRE.md) · [Échéances et vigilances](module-echeances-et-vigilances.md) · [Charge quotidienne](40_PLAN_CHARGE_QUOTIDIEN.md) |
| Direction et coordination | [Direction et pilotage](16_DIRECTION_PILOTAGE.md) · [Indicateurs](17_INDICATEURS_DIRECTION.md) · [Correspondance provisoire avec les référentiels Métropole](38_CORRESPONDANCE_REFERENTIELS_METROPOLE.md) |

### Droits, confidentialité et appropriation

| Sujet | Documents |
| --- | --- |
| Qui peut voir quoi ? | [Profils et droits d’accès](03_PROFILS_ACCES_DROITS.md) · [Profils, droits et traçabilité](30_PROFILS_DROITS_TRACABILITE.md) · [Éthique](25_ETHIQUE.md) |
| Comment suivre les modifications ? | [Traçabilité](12_TRACABILITE.md) · [Historique des versions](13_HISTORIQUE_VERSIONS.md) |
| Où protéger les informations ? | [Sécurité](18_SECURITE.md) · [Hébergement et accès externes](26_INFRA_HEBERGEMENT_ET_ACCES_EXTERNES.md) · [Confidentialité Git](30_CONFIDENTIALITE_GIT.md) |
| Comment présenter l’outil ? | [Mode démonstration](19_MODE_DEMONSTRATION.md) · [Couche didactique](24_COUCHE_DIDACTIQUE_ET_DOCUMENTAIRE.md) · [Carnet d’appropriation](25_CARNET_APPROPRIATION_OUTIL_PARCOURS_APPUI_INSERTION_ARTAG.md) · [Mémoire versionnée](29_MEMOIRE_VERSIONNEE_OUTIL_PARCOURS_APPUI_INSERTION_ARTAG.md) |
| Quelles notices relire avant diffusion ? | [Notice complète](26_NOTICE_DONNEES_PERSONNELLES_COMPLETE.md) · [Version facile à lire et à comprendre](27_NOTICE_DONNEES_PERSONNELLES_FALC.md) · [Lecture accompagnée](28_NOTICE_DONNEES_PERSONNELLES_LECTURE_ACCOMPAGNEE.md) |

### Recette privée du dossier

| Fonction | Contrats et écrans |
| --- | --- |
| Dossiers accessibles et création | [File active serveur](51_FILE_ACTIVE_SERVEUR.md) · [Création contrôlée](54_CREATION_DOSSIER_CONTROLEE.md) |
| Références et identité | [Numéro ARTAG versionné](52_REFERENCE_ARTAG_VERSIONNEE.md) · [Écran de correction et historique](53_ECRAN_REFERENCE_ARTAG.md) · [Identité minimale](55_IDENTITE_MINIMALE_VERSIONNEE.md) |
| Autonomie | [Socle versionné](56_SOCLE_AUTONOMIE_VERSIONNE.md) · [Écran professionnel](57_ECRAN_SOCLE_AUTONOMIE.md) |
| Écrits partagés | [Notes partagées versionnées](49_NOTES_PARTAGEES_VERSIONNEES.md) · [Écran de notes](50_ECRAN_NOTES_PARTAGEES.md) |
| Synthèse courte et note de continuité | [Règles de versionnement](58_BLOCS_COURTS_VERSIONNES.md) · [Écrans de saisie et de relecture](59_ECRANS_BLOCS_COURTS.md) |
| Relation d’aide réservée | [Règles d’accès et historique](64_RELATION_AIDE_RESERVEE_VERSIONNEE.md) · [Écran réservé](65_ECRAN_RELATION_AIDE_RESERVEE.md) |
| Entretien et suites à donner | [Actions rattachées au dossier](66_ACTIONS_SUIVI_RATTACHEES_DOSSIER.md) · [Enregistrement et suite confirmée](67_ENTRETIENS_ET_SUITES_CONFIRMEES.md) · [Écran des entretiens](68_ECRAN_ENTRETIENS_ET_SUITES.md) |

### Bureau, tâches et rappels

| Sujet | Contrats et écrans |
| --- | --- |
| Travail de la journée | [Événements express](46_BUREAU_PRIVE_SAISIE_EXPRESS.md) · [Ergonomie de démonstration](60_ERGONOMIE_BUREAU_FOCUS.md) · [Mode Focus serveur](61_BUREAU_SECURISE_FOCUS.md) |
| Tâches et suites d’entretien | [Tâches personnelles PostgreSQL](41_TACHES_PRIVEES_POSTGRESQL.md) · [Rappels et reports](42_RAPPELS_PRIVES_ET_REPORTS.md) · [Suggestions après entretien](62_SUGGESTIONS_SUITE_ENTRETIEN.md) · [Saisie unique, échéance et rappel](63_TACHE_SAISIE_UNIQUE_ECHEANCE_RAPPEL.md) |

### Audits, migrations et restauration

| Sujet | Documents |
| --- | --- |
| Socle technique | [Habilitations du backend](37_SOCLE_BACKEND_ET_HABILITATIONS.md) · [Notice d’utilisation de l’API](../backend/README.md) |
| PostgreSQL fictif | [Migrations versionnées](48_MIGRATIONS_PRISMA_VERSIONNEES.md) · [Sauvegarde et restauration](47_RECETTE_RESTAURATION_POSTGRES.md) |
| Revues antérieures | [Audit technique et interopérabilité du 22 octobre](36_AUDIT_TECHNIQUE_ET_INTEROPERABILITE_20261022.md) · [Audit et correctifs du backend](43_AUDIT_SECURITE_BACKEND_ET_CORRECTIFS.md) · [Priorités et séparation des modes](44_AUDIT_GROK_PRIORITES_ET_MODES.md) · [Reprise et activation](45_AUDIT_GROK_REPRISE_ET_ACTIVATION.md) |
