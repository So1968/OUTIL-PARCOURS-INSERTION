# Backend ARTAG — développement et recette privée

Le serveur Express écoute sur l’interface locale. Au démarrage par défaut, `/healthz` répond, `/readyz` signale l’absence de base connectée et les routes métier sont fermées. Le démarrage en production est bloqué.

En recette autorisée, la session et les habilitations serveur conditionnent les lectures et écritures. Les contrats décrivent notamment [la création d’un dossier](../docs/54_CREATION_DOSSIER_CONTROLEE.md), [l’identité](../docs/55_IDENTITE_MINIMALE_VERSIONNEE.md), [les notes partagées](../docs/49_NOTES_PARTAGEES_VERSIONNEES.md), [le bloc professionnel réservé](../docs/64_RELATION_AIDE_RESERVEE_VERSIONNEE.md) et [les entretiens avec suite facultative](../docs/67_ENTRETIENS_ET_SUITES_CONFIRMEES.md).

Le projet suit la [stack recommandée](../docs/reference/STACK_RECOMMANDEE.md) et [l’architecture applicative](../docs/27_ARCHITECTURE_APPLICATIVE.md). Les essais utilisent des identités et des dossiers fictifs. Les conditions de validation institutionnelle figurent dans [le guide du projet](../README.md).

## En environnement de développement isolé

```sh
npm ci --prefix backend
npm run backend:test
npm run backend:dev
```

Vérification *statique* du schéma Prisma (avec une URL fictive, sans connexion ni migration de base) :

```sh
DATABASE_URL='postgresql://demo:demo@127.0.0.1:5432/artag_demo?schema=public' npm --prefix backend run db:validate
```

Une future instance ARTAG devra obtenir validation du responsable de traitement, authentification nominative (sessions serveur), configuration chiffrée, sauvegardes testées et traçabilité conforme avant l'ouverture de la moindre route de dossier.

## Règles de conception

- Le rôle est une assertion issue d'une **session vérifiée côté serveur**, jamais la valeur du sélecteur React.
- Chaque accès au dossier doit vérifier **l'affectation effective au dossier** et la finalité professionnelle.
- Le profil technique et le CA ne lisent pas les notes individuelles. La direction lit les indicateurs agrégés ; une consultation ponctuelle du dossier nécessite une dérogation nominative et tracée.
- Les notes réservées ne sont jamais déduites d'un droit de lecture sur le dossier partagé.
- Les connecteurs Insertis, Mon Suivi Social, Outlook et OneDrive sont désactivés par défaut. Aucun secret dans Git ni dans le frontend.

## Lecture du dossier et migrations

En recette privée, `GET /api/dossiers/:caseId/overview` appelle `readCaseOverview`. Ce service vérifie la session et l’affectation au dossier, puis journalise la lecture dans la transaction. La réponse se limite à l’identifiant, à la version et à la date de mise à jour.

La [CI backend](../.github/workflows/backend.yml) déploie les migrations versionnées sur PostgreSQL éphémère, rejoue le déploiement et vérifie la dérive du schéma. La [recette de restauration](../docs/47_RECETTE_RESTAURATION_POSTGRES.md) utilise une seconde base fictive.

## Sessions HTTP : état de préparation

Le backend gère des sessions de huit heures avec jeton aléatoire de 256 bits et hachage en base, jamais une identité ou un rôle provenant des requêtes. Un compte doit être actif en base. La route `GET /api/dossiers/:caseId/overview` n'existe que si une base privée est explicitement injectée côté serveur ; elle ne lit aucune note, ne renvoie aucune identité et journalise toute lecture. Avec sa configuration par défaut, `npm run backend:dev` laisse la base déconnectée et les routes métier fermées. Les tests HTTP utilisent uniquement PostgreSQL fictif.

En recette, le callback OpenID Connect rattache le sujet vérifié au modèle `IdentityLink` pré-provisionné avant d’appeler `issueSession`. L’identité du compte est déterminée côté serveur.

## Authentification nominative — intégration SSO préparée

Le module `src/oidcProvider.js` utilise `openid-client` 6 pour le flux d'autorisation OIDC avec PKCE, state et nonce. `src/authRouter.js` impose une tentative courte à usage unique, et contrôle la correspondance d'un `issuer + subject` cryptographiquement validé avec un lien `IdentityLink` **pré-provisionné** vers un compte actif en base. Il ne crée pas de comptes à partir du nom ou de l'email. La déconnexion révoque la session, et le serveur n'accepte pas d'opérations métier sans une session vérifiée.

Le SSO est **désactivé par défaut**. Un environnement local sécurisé, sous contrôle de la structure, devra fournir `ARTAG_OIDC_ENABLED=1`, `DATABASE_URL`, `ARTAG_OIDC_ISSUER` (tenant dédié), `ARTAG_OIDC_CLIENT_ID`, `ARTAG_OIDC_CLIENT_SECRET`, `ARTAG_PUBLIC_ORIGIN` (HTTPS), `ARTAG_OIDC_REDIRECT_URI` (HTTPS, chemin `/auth/callback`). Ces valeurs ne doivent jamais être commitées. L'instance normale n'a pas ces paramètres et conserve les routes fermées. Le mode production demeure interdit.

Le test d'intégration emploie un fournisseur OIDC **simulé** pour tester les règles métier sans s'authentifier chez Microsoft ; aucune preuve d'interopérabilité réelle avec le tenant ARTAG n'en découle. La mise en production exige une revue SSI/RGPD, une configuration M365/SSO autorisée et un essai en environnement de recette.

## Écriture HTTP et CSRF (désactivés par défaut)

L'activation de la préparation des notes exige `ARTAG_OIDC_ENABLED=1` **et** `ARTAG_ENABLE_SHARED_WRITES=1`, avec `ARTAG_CSRF_SECRET` (au minimum 32 caractères aléatoires) fourni exclusivement par l'environnement de recette autorisé. Le navigateur doit joindre son cookie de session `Secure/HttpOnly`, un `Origin` HTTPS conforme et l'en-tête `X-CSRF-Token` obtenu sur `GET /auth/csrf`. Le serveur vérifie à nouveau le compte, l'affectation, la version du dossier et journalise l'opération dans une transaction PostgreSQL. Aucune écriture externe n'est active. Les écrans dédiés à la recette utilisent le client de même origine. Les écrans historiques restent dans le prototype.

## Tâches personnelles PostgreSQL (recette contrôlée)

Le modèle `WorkTask` et `src/workTaskService.js` introduisent une liste **privée à chaque compte actif**. Les routes `/api/mes-taches` ne sont disponibles que si `ARTAG_ENABLE_WORK_TASKS=1`, `ARTAG_OIDC_ENABLED=1`, `ARTAG_CSRF_SECRET` robuste et les paramètres HTTPS/SSO sont présents. Les mutations demandent un jeton `/auth/csrf`, une session valide, vérifient propriétaire et version puis écrivent un journal transactionnel.

Le volet React ne se manifeste que si `VITE_ARTAG_SECURE_TASKS=1` et si le site est servi en HTTPS ; il ne migre ni ne partage les données du navigateur. Tests avec comptes fictifs, **aucune activation automatique, aucun dossier réel et production toujours interdite**. Détail : `docs/41_TACHES_PRIVEES_POSTGRESQL.md`.

## Protection des tentatives et entretien des sessions — 23 octobre 2026

Les routes de connexion et de callback utilisent un limiteur **mono-processus** de vingt requêtes par adresse TCP et par route sur dix minutes, avec réponse HTTP `429` et `Retry-After`. Les entêtes d'IP déclarée par le navigateur ne sont pas pris en compte. Cette protection ne dispense pas d'un filtrage distribué au niveau du proxy institutionnel.

Sur une base fictive de recette autorisée, les états OIDC et sessions expirées peuvent être comptés sans modification avec `npm --prefix backend run auth:prune -- --dry-run`, en configurant préalablement `ARTAG_PRIVATE_RECIPE_GATE=1` dans l'environnement de l'opérateur. Le mode par défaut est la lecture seule ; les options incompatibles sont refusées. Une purge après rétention de sept jours requiert `--apply` et la confirmation `ARTAG_CONFIRM_AUTH_PRUNE=1`. Cette procédure ne doit être exécutée que dans une base de recette dont l'exploitant a autorisé la maintenance, jamais en production. Une future planification doit faire l'objet d'une validation d'exploitation (base ciblée, compte dédié, conservation, suivi du code retour et des compteurs). Aucun planificateur de production ni purge automatique n'est activé par ce lot. Voir `docs/43_AUDIT_SECURITE_BACKEND_ET_CORRECTIFS.md`.

## Second verrou de recette privée (23/10/2026)

Avant toute initialisation OIDC, `backend/src/server.js` appelle `validateRecipeActivation(process.env)`. Si un module SSO ou métier est activé, `ARTAG_PRIVATE_RECIPE_GATE=1` doit être explicitement configuré, ainsi qu'une origine `ARTAG_PUBLIC_ORIGIN` HTTPS canonique et `ARTAG_OIDC_REDIRECT_URI` sur le chemin `/auth/callback` de cette même origine. Le serveur refuse toujours `NODE_ENV=production`. En cas de configuration absente ou contradictoire, le processus échoue sans afficher de secret.

Ce drapeau est une **protection technique complémentaire**, jamais une preuve de consentement ou de validation ARTAG. Les recettes HTTP qui instancient `createApp` directement conservent leur configuration fictive sans démarrer le serveur. Voir `docs/45_AUDIT_GROK_REPRISE_ET_ACTIVATION.md`.

## Vérification de restauration PostgreSQL sur données fictives

Le workflow GitHub Actions `postgres-recovery.yml` crée quelques données strictement fictives sur la base éphémère, effectue une sauvegarde personnalisée avec `pg_dump`, restaure une seconde base **vide** via `pg_restore --single-transaction`, puis compare les empreintes SHA-256 des enregistrements attendus. La sauvegarde est supprimée sur le runner, jamais publiée dans un artefact. Cette vérification n'est **ni une sauvegarde réelle ARTAG ni une preuve d'homologation** : voir `docs/47_RECETTE_RESTAURATION_POSTGRES.md`.

La CI de restauration applique les migrations versionnées avant la sauvegarde et contrôle le registre ainsi que le schéma après restauration. Les réglages de production relèvent de l’environnement institutionnel.

## Migrations Prisma versionnées — base fictive uniquement

Le dépôt comporte désormais `prisma/migrations/20261023_initial_schema/migration.sql`, généré depuis le modèle Prisma. Les workflows de tests utilisent `npm --prefix backend run db:migrate:ci -- deploy`, puis `status` et `drift`. Le script `ciMigrate.mjs` interdit une base autre que les bases fictives du runner GitHub, et `db:push:test` a été supprimé. **Ne pas appliquer l'initialisation sur une base existante**, ni utiliser ces commandes dans un environnement ARTAG. Voir `docs/48_MIGRATIONS_PRISMA_VERSIONNEES.md`.

## Numéro ARTAG versionné — préparation serveur

`GET` et `PATCH /api/dossiers/:caseId/reference-artag` utilisent le verrou du module d'écritures partagées et la session serveur. Ce premier périmètre exige la référente titulaire du dossier non archivé ; une délégation de notes ne suffit pas. La correction exige CSRF, version attendue et motif, conserve ancienne/nouvelle référence dans `CaseReferenceRevision`, incrémente la version commune aux notes et écrit l'audit dans une transaction sérialisable. La lecture inclut un historique paginé et audité. Aucun numéro n'est généré ni aucun dossier créé. Pas de nouvel écran ni d'activation institutionnelle ; contrat et limites : [52_REFERENCE_ARTAG_VERSIONNEE.md](../docs/52_REFERENCE_ARTAG_VERSIONNEE.md).

## Inventaire de conservation (recette fictive uniquement)

Voir [le périmètre de l'inventaire](../docs/73_INVENTAIRE_CONSERVATION_RECETTE.md). Avec le verrou de recette explicitement configuré, la commande `npm --prefix backend run retention:inspect -- --archives-before=2026-01-01` compte une cohorte d'archives antérieures à la date d'exemple (UTC), sans lire de contenu ni supprimer. Cette date n'est pas une règle de conservation. Aucune exécution sur une base réelle n'est autorisée.

## Chiffrement applicatif — brique isolée de recette

Le module `src/contentEncryption.js` expérimente des enveloppes authentifiées AES-256-GCM et la lecture de versions associées à des clés différentes. Les tests injectent exclusivement des clés aléatoires éphémères. Aucun service métier ne l'utilise encore ; aucun champ PostgreSQL n'est migré ni chiffré par ce lot. Voir [le périmètre et les prérequis](../docs/74_CHIFFREMENT_RECETTE.md). Le coffre de clés, les procédures de restauration et la migration devront être validés indépendamment.

La recette de restauration inclut également des enveloppes chiffrées fictives sur deux versions, avec deux clés temporaires séparées de la sauvegarde. Ce test n'active pas le chiffrement des notes métier ni du fichier de sauvegarde complet. Voir [la recette PostgreSQL](../docs/47_RECETTE_RESTAURATION_POSTGRES.md).
