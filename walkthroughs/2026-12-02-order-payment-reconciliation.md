# Réconciliation durable des paiements — compte rendu

## What I built

La reprise KratosPay n'est plus un simple balayage local dépendant d'une instance. Chaque tentative conserve désormais sa dernière vérification, sa prochaine échéance et son nombre de tentatives. Les lignes dues sont réclamées atomiquement en base avec un bail court, puis replanifiées selon un délai progressif jusqu'à leur résolution ou leur passage explicite à `UNRECOVERABLE` après 24 heures.

Les webhooks signés restent le mécanisme principal. Ils continuent d'être traités même lorsque l'opérateur a été désactivé après le lancement du paiement, et un webhook tardif peut encore résoudre une transaction `UNRECOVERABLE`.

## Plan coverage

| Plan item | Status | Where |
| --- | --- | --- |
| Métadonnées durables de vérification | Terminé | `BackendKati/prisma/schema.prisma` et migration `20261202120000_reconciliation_paiements_durable` |
| Réclamation sûre entre plusieurs instances | Terminé | CTE atomique avec `FOR UPDATE SKIP LOCKED` dans `PaiementsService.reprendre` |
| Temporisation progressive | Terminé | `delaiRepriseMs` et replanification persistée |
| État final irrécupérable | Terminé | statut `UNRECOVERABLE`, exposé dans les échecs admin |
| Webhooks indépendants des interrupteurs opérateur | Terminé | traitement dans `PaiementsService.appliquer`, testé avec Orange et MTN désactivés |
| Suivi direction | Terminé | compteur, dernière et prochaine vérification dans `PaymentGatewayWorkspace` |
| Matrice de tests commandes/paiements | Terminé | 11 suites backend ciblées, 209 tests réussis |

## Comportement opérationnel

- Une nouvelle transaction en attente reçoit une première échéance de consultation à une minute.
- Les reprises suivantes utilisent les délais 1, 2, 5, 10, 30 puis 60 minutes.
- La réclamation en base incrémente le compteur et pose un bail de deux minutes avant l'appel KratosPay.
- Une réponse `PENDING`, inconnue ou une erreur réseau reprogramme la transaction.
- Une réponse finale `SUCCESS` ou `FAILED` supprime la prochaine échéance.
- Après 24 heures sans résolution, la tentative passe à `UNRECOVERABLE`.
- Un webhook signé tardif peut encore transformer cet état en succès ou en échec ; un simple statut d'attente tardif ne rouvre pas la transaction.

## Tests

- Backend ciblé : 11 suites, 209 tests réussis.
- Prisma : génération et validation du schéma réussies.
- Backend : lint ciblé et build réussis.
- Admin KratosPay : 4 tests de composant réussis.
- Admin : typecheck et build de production réussis.
- Vitrine : typecheck et 68 tests réussis lors de la validation des phases 1 à 3 ; aucun fichier vitrine n'a changé pendant cette phase.

La matrice couvre commande classique, marketplace mono et multiboutique, client connecté et invité, paiement complet, acompte avec solde, refus, annulation, solde insuffisant, attente puis succès, webhook en double, coupure réseau, récupération UUID, expiration après 24 heures et séparation vendeur.

## Deviations

- Le verrou long n'est pas maintenu pendant l'appel HTTP. La ligne est réclamée atomiquement, puis protégée par un bail persistant de deux minutes afin d'éviter de bloquer une transaction SQL pendant une dépendance réseau.
- Aucun nouvel environnement Coolify n'est requis. La migration doit être appliquée avec le déploiement backend.
- La concurrence réelle de deux processus PostgreSQL n'a pas été exécutée localement ; la requête atomique et sa présence sont vérifiées par tests unitaires.

## Notes for reviewer

- Les interrupteurs Orange/MTN ne bloquent que les nouvelles demandes. Ils ne doivent jamais filtrer un webhook ou une reprise déjà engagée.
- L'état `UNRECOVERABLE` est volontairement visible dans l'onglet des échecs, avec le nombre de contrôles et sans bouton de nouvelle consultation automatique.
- Une transaction dont l'appel initial a été envoyé mais dont aucun UUID n'a été reçu ne peut pas être consultée par UUID. Elle dépend d'un webhook, puis devient `UNRECOVERABLE` après la fenêtre de reprise.

