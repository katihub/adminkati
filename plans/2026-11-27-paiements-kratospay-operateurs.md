# Paiements KratosPay et activation par operateur

## Objectif

Ouvrir les commandes et paiements sans dependance a la cloture juridique, migrer l'integration KratosPay vers le contrat courant et permettre a la direction d'activer ou desactiver Orange Money et MTN Mobile Money sans redeploiement.

## Contrat fonctionnel

- La cloture juridique reste visible et administrable, mais ne bloque plus une commande, un acompte ou un versement echelonne.
- Une tentative KratosPay utilise l'API `/transactions`, une cle Bearer, un identifiant d'application et une cle d'idempotence interne.
- L'UUID retourne par KratosPay est conserve et utilise pour les consultations ulterieures.
- Un webhook deja engage continue d'etre traite meme si son operateur est ensuite desactive.
- Seule une personne ayant exactement le role `direction` peut modifier l'etat d'Orange Money ou de MTN Mobile Money.
- La vitrine ne propose que les operateurs actifs ; le backend reste l'autorite et refuse toute nouvelle tentative sur un operateur desactive.

## Donnees et migration

1. Ajouter `passerelle_transaction_id` nullable et indexe de facon unique a `paiements_passerelle`.
2. Ajouter `reglages_operateurs_paiement` avec une ligne `orange` et une ligne `mtn`, actives lors de la migration pour conserver le comportement existant.
3. Conserver `trans_id` comme cle d'idempotence KatiMarket et de liaison metier.
4. Ne modifier aucune tentative historique ne possedant pas encore d'UUID KratosPay ; elle reste traitable par webhook si sa cle d'idempotence revient.

## Backend

1. Remplacer les variables et le contrat HTTP KratosPay historiques par `KRATOSPAY_API_KEY`, `KRATOSPAY_APPLICATION_ID`, `/transactions`, les champs snake_case et le numero national.
2. Normaliser les reponses et webhooks avec UUID, cle d'idempotence, metadata et statuts officiels.
3. Enregistrer l'UUID avant d'appliquer la reponse ; consulter et reprendre par UUID.
4. Retrouver un webhook par cle d'idempotence ou UUID de passerelle.
5. Exposer la disponibilite publique des operateurs et une ecriture direction-only dont l'auteur et la date sont conserves en base.
6. Verifier l'operateur actif avant l'insertion d'une nouvelle tentative, jamais pendant le traitement d'une confirmation existante.
7. Retirer les trois appels transactionnels a `exigerCloture()`.

## Administration

1. Etendre l'espace KratosPay existant avec deux interrupteurs shadcn-vue.
2. Ne rendre la section visible qu'au role exact `direction`.
3. Afficher l'etat courant et desactiver les controles pendant une mutation.

## Vitrine

1. Charger une seule fois la disponibilite publique des operateurs dans les formulaires de paiement.
2. Masquer les choix desactives, supprimer une selection devenue invalide et afficher un message quand aucun operateur n'est ouvert.
3. Couvrir paiement marketplace, paiement de commande historique et versement echelonne.

## Tests

- Contrat HTTP officiel : en-tetes, URL, payload, numero, UUID, idempotence et lecture de statut.
- Webhook : recherche par UUID/cle interne, rejeu idempotent, traitement maintenu apres desactivation.
- Autorisation : lecture publique minimale, modification refusee au gestionnaire et accordee a la direction.
- Decouplage : commandes avec/sans compte et paiements echelonnes ne consultent plus la cloture juridique ; devis puis commande conserve le meme comportement.
- Administration : interrupteurs visibles et mutations coherentes.
- Vitrine : un operateur desactive n'est pas propose et aucun paiement n'est envoyable si les deux sont fermes.

## Deploiement Coolify

- Ajouter les nouvelles variables sans exposer la cle a la vitrine.
- Appliquer la migration avant le backend.
- Configurer le webhook public, certifier en sandbox, puis remplacer la cle de test par la cle live.

## Phase 4 - Recette sandbox

1. Verrouiller localement les dix issues : succes Orange/MTN, refus, solde insuffisant, attente, webhook rejoue ou invalide, coupure apres envoi, reprise UUID et operateur suspendu.
2. Ajouter un runner distant qui refuse une base de production et toute cle autre que `sk_test_`.
3. Exiger les numeros declencheurs propres a l'application sandbox KratosPay ; ils ne sont pas publics dans la documentation.
4. Creer les cinq transactions distantes, conserver leur UUID et consulter chaque issue asynchrone par `GET /transactions/{uuid}`.
5. Documenter les preuves locales et les preconditions restantes pour lancer la recette distante.

## Hors perimetre

- Activation de paiements par carte ou GIMAC.
- Modification des regles de remboursement et de reversement, sauf compatibilite du client KratosPay commun.
- Suppression des preuves ou de l'interface de cloture juridique.
