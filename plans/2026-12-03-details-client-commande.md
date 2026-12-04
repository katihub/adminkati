# Détails du client dans une commande

## Objectif

Afficher dans la fiche détaillée d’une commande les informations personnelles utiles du client : nom, adresse e-mail, téléphone du compte et coordonnées de livraison, sans élargir l’accès aux rôles non autorisés.

## Cause observée

Le composant d’administration attend `clientNom` et `clientTelephone`, mais la lecture détaillée de la commande ne joint pas le client et son profil. La projection reçoit donc des valeurs absentes et affiche « Détails client indisponibles ».

## Travaux

1. Ajouter des tests backend prouvant que la direction reçoit le nom, l’e-mail et le téléphone du client, tandis que la préparation ne reçoit pas ces données personnelles supplémentaires.
2. Charger le client et son profil après validation du périmètre d’accès à la commande, puis enrichir uniquement la projection destinée aux rôles financiers autorisés.
3. Étendre le contrat TypeScript de l’administration avec `clientCourriel`.
4. Adapter le panneau client pour afficher toute information disponible et ne montrer l’état vide que lorsqu’aucun nom, e-mail, téléphone ou renseignement de livraison n’existe.
5. Ajouter les libellés français et anglais et des tests de rendu couvrant les informations complètes et partielles.
6. Exécuter les tests ciblés, le typecheck, le lint et le contrôle i18n, puis consigner les résultats dans le walkthrough correspondant.

## Sécurité et confidentialité

- Les contrôles de propriété et de rôle restent exécutés avant toute exposition des données.
- Les informations du profil client sont réservées aux rôles déjà autorisés à voir les données financières et client (`direction`, administration et `comptoir`).
- Les rôles de préparation et les autres clients ne gagnent aucun accès à ces informations.
- L’adresse et le téléphone de livraison restent ceux figés au moment de la commande afin de préserver l’historique.

## Critères d’acceptation

- Une commande liée à un client affiche son nom, son e-mail, son téléphone et ses coordonnées de livraison disponibles.
- Une information manquante n’efface pas les autres informations présentes.
- « Détails client indisponibles » n’apparaît que si aucune donnée client exploitable n’est disponible.
- Aucun élargissement de données n’est observé pour la préparation ou un client tiers.
