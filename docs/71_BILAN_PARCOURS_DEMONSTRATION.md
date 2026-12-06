# Bilan de parcours — démonstration

Reprise de la PR #94 du 2 décembre sur le socle fiabilisé de main (PR #98). Données fictives uniquement.

- Le bilan est enregistré dans le journal individuel avec date du relais, date du bilan, situation, point de vue de la personne, appréciation, prochaine démarche et repères de rendez-vous.
- Seules les traces d'entretiens individuels en présentiel depuis le relais, jusqu'à la date du bilan, servent à la proposition. Une date connue hors journal peut être saisie. Un rendez-vous proposé n'est pas un rendez-vous convenu.
- Les 7 et 10 semaines sont des hypothèses de planning modifiables ; en intensité adaptée, aucun délai par défaut. La correspondance Itinéraire activité / Parcours social est une hypothèse de travail à valider, le libellé Insertis original est conservé.
- Les dates, l'ordre chronologique et les intervalles sont contrôlés ; un échec d'enregistrement conserve la saisie.
- Le stockage de démonstration reste local, non transactionnel. Aucun transfert, aucun traitement de dossiers réels, aucun moteur de règles institutionnelles ni création automatique de rendez-vous.

À poursuivre : file transversale de suivi, dates de début du parcours et de l'intensité, historique des changements, validation des jalons avec les référentiels et convention, puis migration vers le mode serveur sécurisé. Recette CI obligatoire avant intégration.
