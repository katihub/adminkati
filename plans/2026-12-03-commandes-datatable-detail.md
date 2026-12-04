# Implementation Plan — commandes en DataTable et détail structuré

## 1. What the mockups show

Les deux références visuelles conservent la charte KatiMarket blanche, bleu marine et orange, mais remplacent les listes verticales étroites par une table opérationnelle. Une ligne sélectionnée est signalée par une bordure orange et ouvre un panneau de détail à droite, lisible sans quitter la liste.

- **M1 — En-tête de rubrique** : titre, aide courte et filtres existants.
- **M2 — DataTable des commandes** : référence, client, articles, remise, paiement, montant, statut et date.
- **M3 — Ligne sélectionnée** : fond discret, repère orange et chevron.
- **M4 — Détail sélectionné** : en-tête référence/statut, actions, client, livraison, paiement, produits et historique.
- **M5 — Variante vendeur** : la table et le détail portent uniquement sur la sous-commande de sa boutique.
- **M6 — Actions vendeur** : signaler une ligne indisponible, ouvrir la livraison, consulter le paiement et imprimer la fiche.
- **M7 — Responsive implicite** : table défilable horizontalement ; sur petit écran, la liste et le détail se succèdent au lieu de rester côte à côte.
- **États non montrés** : chargement, liste vide, erreur, détail incomplet et pagination progressive doivent conserver les traitements existants.

## 2. What the requirement asks for

- **R1 — Explicite** : afficher les commandes de l’administration dans un DataTable.
- **R2 — Explicite** : afficher une interface de détail bien structurée après sélection d’une commande administrateur.
- **R3 — Explicite** : afficher les commandes vendeur dans un DataTable.
- **R4 — Explicite** : afficher une interface de détail bien structurée après sélection d’une commande vendeur.
- **R5 — Explicite** : proposer au vendeur plusieurs actions directement depuis la commande.
- **R6* — Impliqué** : conserver filtres, chargement progressif, erreurs, états vides et contrôles d’autorisation existants.
- **R7* — Impliqué** : préserver l’utilisation mobile avec un tableau défilable et un détail empilé.

## 3. Mapping

| Élément | Exigence | Verdict | Décision |
| :-- | :-- | :-- | :-- |
| M1 | R6 | MATCH | Réutiliser les filtres et en-têtes existants. |
| M2 | R1, R3 | MATCH | Construire les lignes avec les primitives de table déjà présentes. |
| M3 | R2, R4 | MATCH | Conserver la sélection pilotée par référence. |
| M4 | R2, R4 | MATCH | Réutiliser les sous-composants admin et créer un détail vendeur ciblé. |
| M5 | R3, R4 | MATCH | Ne jamais mélanger les autres boutiques de la commande globale. |
| M6 | R5 | PARTIAL | Seules les actions réellement supportées sont branchées : refus de ligne, livraison, paiement et impression navigateur. Aucun faux bouton d’acceptation ou de préparation sans contrat backend. |
| M7 | R7 | REQUIREMENT-ONLY | Définir le repli responsive à partir des conventions existantes. |

## 4. Cut from the mockups

| Élément | Raison |
| :-- | :-- |
| Boutons vendeur « Accepter », « Préparer » et « Marquer prête » | Aucun endpoint vendeur ne porte actuellement ces transitions ; afficher des actions inertes serait trompeur. |
| Dialogue global de refus de commande | Le contrat existant refuse une ligne précise avec un motif ; il est conservé et replacé dans le détail. |
| Nouvelle navigation latérale | Hors périmètre : les deux applications possèdent déjà leur shell. |
| Données fictives et métriques décoratives | Hors exigence et non fournies par les API. |

## 5. Gaps — required but not designed

- **Données client vendeur** : le contrat actuel des sous-commandes ne renvoie pas le profil ni l’adresse. Le détail affichera les données contractuelles existantes (produits, livraison, paiement, montants, dates) sans inventer de coordonnées ; les coordonnées utiles restent disponibles dans la rubrique Livraison selon son périmètre.
- **Tri de colonnes** : non demandé et non supporté par l’endpoint vendeur. Les filtres admin existants restent la source de tri.
- **Mobile** : table avec défilement horizontal et panneau de détail sous la table ; aucune colonne critique n’est supprimée.

## 6. Build plan

### Phase 1 — DataTable administrateur

- [ ] Remplacer les cartes de `adminkati/app/components/orders/ListPanel.vue` par une table accessible et sélectionnable.
  - Reuses: `@/components/ui/table`, `Badge`, `formatMontant`, `formatDateCourte`, `comptoirLabel`.
  - Done when: les colonnes essentielles sont visibles, la ligne sélectionnée est identifiable et un clic émet la référence.
- [ ] Adapter `adminkati/app/pages/orders.vue` au ratio table/détail et au repli mobile.
  - Done when: la table n’est plus comprimée à 320 px et le détail existant reste entièrement utilisable.
- [ ] Supprimer l’ancien rendu `OrdersListItem` seulement s’il n’a plus de consommateur.

### Phase 2 — DataTable et détail vendeur

- [ ] Extraire la rubrique commandes de `websitekati/src/components/marketplace/SellerWorkspace.tsx` vers des composants ciblés sous `websitekati/src/components/marketplace/vendeur/`.
  - Done when: `SellerWorkspace` orchestre les données sans contenir le grand rendu table/détail.
- [ ] Construire une table sélectionnable et un détail structuré à partir de `ShopOrder`.
  - Files: nouveau composant TSX et styles de `websitekati/src/app/espace-vendeur/seller-workspace.module.css`.
  - Done when: la sélection affiche statut, paiement, lignes, totaux et date de la sous-commande.
- [ ] Brancher les actions vendeur réelles.
  - Refus d’une ligne via `POST /marketplace/boutiques/:boutiqueId/lignes/:ligneId/refus`.
  - Accès direct aux rubriques Livraison et Paiements.
  - Impression navigateur du détail sélectionné.
  - Done when: chaque bouton produit un effet observable et respecte les capacités renvoyées par l’API.

### Phase 3 — États, responsive et accessibilité

- [ ] Préserver les états chargement, erreur, vide et chargement de page suivant.
- [ ] Ajouter les libellés français/anglais nécessaires côté administration.
- [ ] Vérifier navigation clavier, focus visible, intitulés de colonnes, boutons et tableau défilable sur mobile.

## 7. Data contracts

- `GET /commandes/equipe/annuaire` : existe ; fournit les lignes du DataTable administrateur.
- `GET /commandes/:reference` : existe ; fournit le détail administrateur.
- `GET /vendeurs/mes-boutiques/:id/commandes` : existe ; fournit 30 sous-commandes, paiement, lignes, montants et capacité `lignesRefusables`.
- `POST /marketplace/boutiques/:boutiqueId/lignes/:ligneId/refus` : existe ; seule mutation directe de commande vendeur actuellement disponible.
- Aucun changement de schéma de base de données prévu.

## 8. Test plan

- Test composant admin : en-têtes du DataTable, contenu d’une ligne, sélection et pagination progressive.
- Test composant admin : maintien du détail après sélection.
- Test vendeur : table, sélection, détail et actions permises/interdites selon `lignesRefusables`.
- Test vendeur : le refus envoie le motif au bon endpoint et actualise la liste.
- Typecheck, lint et builds des deux interfaces.
- QA rendue desktop et mobile avec Playwright si l’application locale et une session exploitable sont disponibles ; sinon tests de composants et capture d’un état authentifiable documenté.

## 9. Risks

- Le panneau vendeur est actuellement dans un composant très volumineux ; l’extraction doit rester limitée aux commandes pour éviter une refonte adjacente.
- L’API vendeur ne propose pas les transitions générales de sous-commande ; elles ne doivent pas être simulées côté client.
- L’administration auto-sélectionne la première commande ; le ratio table/détail doit rester lisible sur les écrans de largeur moyenne.

## 10. Needs a decision

Aucune décision bloquante. Par défaut, les actions vendeur sont limitées aux capacités backend existantes afin de garantir qu’aucun bouton ne soit décoratif ou trompeur.
