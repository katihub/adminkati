# Caisse — soldes vendeurs

Dans Transactions plateforme, permettre à la direction de lire ce qui est payable et de retrouver chaque sous-commande. Réutiliser CashTransactionRegister, Button, formatMontant, useCaisseTransactions et useCaisseShopLedger de app/composables/useCaisse.ts. Conserver les contrôles d'accès, les filtres et le registre paginé.

## Contrat et états

GET /caisses/transactions conserve boutiques[].soldeDisponibleFcfa et soldeGeleFcfa (retraits). Ajouter geleCommandesFcfa, reverseTotalFcfa et commandesVendeur, liste de reference, commande, statut, produitsFcfa, commissionFcfa, livraisonFcfa, netFcfa et etat (gele, libere, annule, a_verifier). Le serveur fournit les entiers en FCFA. Le registre existant conserve son propre périmètre temporel.

Préserver chargement, erreur et nouvelle tentative des requêtes. Signaler une liste vide ou sans correspondance. En cas de réponse ancienne, distinguer la donnée absente d'un montant nul. Une sous-commande libérée ne prouve pas un retrait payé.

## Livraison par étapes

1. Étendre app/types/api/caisse.ts. Vérifier qu'une réponse avec deux boutiques et les quatre états est typée.
2. Dans app/components/operations/CashTransactionRegister.vue et i18n/locales/caisse/fr.json et en.json, isoler le cumul plateforme et remplacer les cartes par des lignes lisibles sur mobile. Séparer commandes gelées, disponible, retraits en cours et déjà reversé. Masquer les boutiques sans activité par défaut avec option de les afficher. Vérifier recherche et affichage des boutiques avec historique seul.
3. Dans ce même composant, ouvrir pour chaque boutique ses seules commandes, références, produits, commissions, livraison, net et état. Conserver l'accès aux écritures. Vérifier qu'aucun prorata de paiement client n'alimente le solde vendeur.

## Validation et hypothèses

Tester la séparation de deux vendeurs, le gel distinct des retraits, les annulations et le rapprochement, les filtres et la réponse partielle. Vérifier les libellés FR/EN et les largeurs mobile et bureau. Risque principal au déploiement décalé des deux API et interface. Privilégier une indication indisponible si les champs manquent. Aucun arbitrage bloquant.
