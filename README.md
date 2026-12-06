# PROJET ARTAG — OUTIL DE PARCOURS ET D’APPUI

L’outil accompagne le suivi des parcours d’insertion et l’Appui TNS à l’ARTAG. La branche `main` rassemble le code intégré. Les propositions en cours se consultent dans les [demandes de fusion](https://github.com/So1968/OUTIL-PARCOURS-INSERTION/pulls).

## Ce que l’on peut utiliser

| Espace | Fonctions présentes dans `main` | Conditions |
| --- | --- | --- |
| Démonstration, au démarrage habituel | Évaluation avec la personne, file active, dossier, Appui TNS, bureau quotidien et vues de direction selon le profil simulé. | Données fictives uniquement. Une partie des saisies est conservée dans le navigateur. |
| Recette privée, sur activation explicite | Bureau, tâches et rappels. Selon les modules ouverts, file active serveur, création d’un dossier, identité, autonomie, synthèse courte, note de continuité, notes partagées, relation d’aide réservée et entretiens avec suite facultative. | Écrans distincts reliés à l’API, configuration HTTPS, session professionnelle et droits côté serveur. L’activation institutionnelle et les essais avec le véritable SSO restent à valider. |

Le serveur bloque le démarrage en production. Les liens ou brouillons pour Insertis et Mon Suivi Social préparent une saisie humaine. Une connexion institutionnelle à ces outils, à Outlook ou à OneDrive exige une autorisation et une recette dédiées.

- Pour reprendre le développement, consulter le [point de reprise du 6 décembre 2026](docs/69_CONSOLIDATION_TRAVAUX_RECENTS_20261206.md) : travaux intégrés, bilan Insertis en attente, anomalies et lots suivants.
- Pour comprendre les écrans et leurs règles, ouvrir [l’index des documents](docs/INDEX.md).
- Pour suivre le dossier côté serveur, voir [la file active](docs/51_FILE_ACTIVE_SERVEUR.md), [les deux écrans de synthèse et de continuité](docs/59_ECRANS_BLOCS_COURTS.md) et [les entretiens et leurs suites](docs/68_ECRAN_ENTRETIENS_ET_SUITES.md).
- Pour préparer les essais techniques, lire [la notice du backend](backend/README.md), [les migrations](docs/48_MIGRATIONS_PRISMA_VERSIONNEES.md) et [la recette de restauration](docs/47_RECETTE_RESTAURATION_POSTGRES.md).

## Démarrer la démonstration

Utiliser Node.js 22, version majeure indiquée dans [`.nvmrc`](.nvmrc). Depuis la racine du dépôt, installer les dépendances verrouillées et ouvrir l’adresse locale affichée par Vite.

```bash
npm ci --prefix frontend
npm run dev
```

## Vérifier une modification

Depuis la racine, après installation du frontend et avec des données fictives uniquement.

```bash
npm run lint
npm test
npm run build
npm run privacy
npm ci --prefix backend
npm run backend:test
```

`npm test` lance les tests de l’interface. `npm run backend:test` lance les tests de l’API. Les essais qui exigent PostgreSQL s’exécutent dans [la CI backend](.github/workflows/backend.yml). [Un contrôle distinct](.github/workflows/postgres-recovery.yml) sauvegarde puis restaure une base fictive.

## Se repérer dans le dépôt

| Emplacement | À y chercher |
| --- | --- |
| [frontend/src](frontend/src/) | Interface React, écrans de démonstration et écrans de recette. |
| [backend](backend/) | API Express, services d’habilitation, schéma Prisma, migrations et tests. |
| [public](public/) | Logo ARTAG utilisé par Vite. |
| [docs](docs/INDEX.md) | Cadre métier, notices, contrats des écrans, décisions et comptes rendus de recette. |
| [docs/reference](docs/reference/) | Brief de conception, feuille de route, stack recommandée et modèles cibles. |
| [scripts](scripts/) et [workflows](.github/workflows/) | Contrôle de confidentialité et vérifications automatisées. |

## Important
Ce projet ne doit pas être réinventé.

Il ne faut pas :
- changer la logique métier
- renommer les parties validées
- simplifier librement la structure
- proposer une autre direction produit
- remplacer les spécifications par une interprétation personnelle
- transformer le projet en simple maquette décorative
- transformer le projet en dashboard startup
- transformer le projet en formulaire administratif compact

## Principe de travail
Le projet doit être exécuté fidèlement à partir :
- du code existant
- des assets réels
- des fichiers contenus dans le dossier `docs/`

En cas de doute :
- conserver l’existant
- ne rien inventer
- ne pas improviser

## Entrées principales validées
- Parcours social / socio-professionnel
- Appui TNS
- Direction

## Assets obligatoires
Le vrai logo ARTAG doit être utilisé :
- fichier : `public/logo-artag.png`
- ne pas déformer
- ne pas recolorer
- vérifier qu’il s’affiche réellement

## Signature à conserver
Outil conçu par Sofia de los Rios dans le cadre de sa mission

Toujours écrire :
- Sofia avec un f
- de los Rios

## Règle finale
Aucune partie du projet ne doit être modifiée hors des spécifications fournies dans `docs/`.

## Entretien du dépôt et confidentialité

Quelle que soit la visibilité du dépôt GitHub, les dossiers de bénéficiaires, les exports de travail, les documents confidentiels et les secrets d’accès restent dans les espaces autorisés par l’ARTAG. Le contrôle automatique de confidentialité recherche des chemins, extensions et motifs définis dans les fichiers suivis. Son résultat porte uniquement sur ce périmètre.

Pour comparer une branche avec `main`, vérifier ses différences et sa demande de fusion, y compris lorsque le nom évoque un ancien lot. Le [suivi du tri des branches historiques](https://github.com/So1968/OUTIL-PARCOURS-INSERTION/issues/71) conserve les décisions à instruire. Les archives existantes utilisent notamment des tags sous `archive/20261022/`.
