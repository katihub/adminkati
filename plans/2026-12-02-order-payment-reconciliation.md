# Réconciliation durable des paiements de commande

## Objectif

Rendre la consultation périodique KratosPay durable et sûre avec plusieurs instances, tout en conservant le webhook signé comme voie principale. Une transaction non résolue doit être replanifiée avec temporisation progressive puis atteindre un état final explicite, sans empêcher un webhook tardif de l'appliquer.

## Réutilisation

- `PaiementsService.reprendre` et `PaiementsService.appliquer` pour la réconciliation et l'idempotence.
- `KratospayClient.consulter` pour la lecture par UUID.
- La table `boutique.paiements_passerelle` comme file durable.
- L'écran admin `PaymentGatewayWorkspace` pour rendre le nouvel état terminal compréhensible.

## Contrat de données

`boutique.paiements_passerelle` gagne :

- `derniere_verification_le timestamptz null` ;
- `prochaine_verification_le timestamptz null` ;
- `tentatives_verification integer not null default 0`.

`UNRECOVERABLE` devient l'état terminal d'une tentative qui n'a pas pu être résolue dans la fenêtre de reprise. Un webhook signé tardif peut toujours la faire passer à `SUCCESSFUL` ou `FAILED`.

## Phase 4 — Réconciliation robuste

- **Quoi :** réclamer atomiquement les tentatives dues avec `FOR UPDATE SKIP LOCKED`, incrémenter leur compteur avant l'appel externe, puis programmer la prochaine vérification selon un délai progressif.
- **Où :** migration Prisma, `schema.prisma`, `paiements.service.ts`.
- **Terminé quand :** deux cycles concurrents ne reçoivent pas la même ligne ; une attente est replanifiée ; une ligne trop ancienne devient `UNRECOVERABLE` ; un webhook tardif reste applicable.

- **Quoi :** exposer les dates et le compteur à la direction et afficher le nouvel état terminal.
- **Où :** contrat admin des paiements, traductions et espace KratosPay.
- **Terminé quand :** la direction distingue une attente normale d'une transaction irrécupérable et voit la prochaine vérification.

## Phase 5 — Tests

- **Quoi :** compléter les tests de réconciliation, idempotence, coupure réseau, récupération UUID, expiration et cloisonnement vendeur, puis exécuter les suites couvrant commandes classiques, marketplace mono/multiboutique et accès avec/sans compte.
- **Où :** suites backend paiements, commandes, marketplace et vendeurs ; test admin de l'espace passerelle.
- **Terminé quand :** la matrice demandée est reliée à des tests réussis ou signalée explicitement comme défaut restant dans le rapport.

## États asynchrones

- Une ligne réclamée reçoit immédiatement un bail via `prochaineVerificationLe`, ce qui empêche une autre instance de la prendre pendant l'appel réseau.
- Une réponse `PENDING`, un statut inconnu ou une erreur de consultation reprogramme la ligne.
- `SUCCESS` et `FAILED` annulent toute prochaine vérification.
- L'absence durable d'UUID ou l'épuisement de la fenêtre de reprise produit `UNRECOVERABLE`.

## Risques et hypothèses

- La fenêtre maximale reste de 24 heures, cohérente avec l'expiration actuelle des commandes marketplace.
- Les webhooks ne consultent jamais le réglage actif/inactif d'un opérateur ; ce réglage ne protège que les nouvelles demandes.
- Le verrou est un bail persistant porté par `prochaineVerificationLe`, acquis dans une requête SQL atomique ; aucun verrou de transaction n'est conservé pendant l'appel HTTP.
