# Fiabilisation des écrans de démonstration — lot du 6 décembre 2026

Périmètre : correctifs ciblés issus de la revue du 6 décembre. Aucun changement de schéma serveur, de droits, de connecteurs ou de données réelles.

| Constat | Correctif proposé | Recette |
| --- | --- | --- |
| Identifiant variant en casse ou espaces | Refuser les réimports ambigus, y compris si une clé demeure dans les actions, journaux, brouillons, repères autonomie, tâches ou références documentaires. Pas de migration automatique des clés. | Réimport fictif et conservation des clés historiques. |
| Sauvegarde fiche minute | Contrôler le retour du stockage et conserver la saisie si refus. | Test d'interface simulant un refus. |
| Recalcul global et préremplissage | Compléter uniquement les dossiers non travaillés ; aucun écrasement des priorités, statuts, notes ou échéances existants. | Test de conservation du suivi. |
| Stockage inaccessible | Retourner false si localStorage est absent ou inaccessible, y compris en suppression. | Tests des refus et du getter inaccessible. |
| Presse-papiers | Attendre la confirmation et afficher le refus. | Test de copie rejetée. |
| Remise à zéro fiche minute | Ne vider l'écran qu'après confirmation de suppression. | Test d'échec puis succès. |
| Encodage CSV | UTF-8 strict puis Windows-1252, refus d'un BOM UTF-8 invalide, caractères de contrôle et guillemets non fermés. | Tests UTF-8, BOM, Windows-1252 et format invalide. |

Correctif additionnel : le message de succès de l'application d'une suggestion dans la fiche dossier dépend du résultat de l'enregistrement.

Limites : les écritures sur plusieurs clés locales ne sont pas transactionnelles ; aucune récupération automatique de clés anciennes ambiguës, aucun import serveur. Un fichier Windows-1252 ne peut pas toujours être distingué de toutes les autres sources par son contenu seul. Le mode de démonstration reste strictement fictif. La règle de confidentialité reste valable même en dépôt privé. La recette CI doit être vérifiée avant fusion. Les textes métier, rythmes et règles de parcours ne sont pas modifiés.
