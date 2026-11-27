# Implementation Plan — Zone médias d’accueil

## 1. What the mockup shows

La référence propose deux créations promotionnelles horizontales, autonomes et placées côte à côte dans une surface claire. La capture de KatiMarket réserve une bande compacte sous le carrousel de promotions, avant « Meilleures ventes ». L’intention est d’utiliser cette respiration comme une vitrine visuelle administrable, sans ajouter de copie HTML au-dessus des créations.

- M1 — Deux cartes médias horizontales de largeur égale, au ratio proche de 2,5:1.
- M2 — Visuels aux angles arrondis, séparés par une petite gouttière.
- M3 — Titres, offres, produits et boutons intégrés dans les pixels des créations de référence.
- M4 — Aucune en-tête de section visible.
- M5 — La zone cible occupe uniquement la colonne centrale de l’ouverture de l’accueil.
- M6 — Un seul écran desktop est fourni ; le comportement mobile n’est pas illustré.
- M7 — Les états chargement, vide, erreur, focus et désactivation ne sont pas montrés.

## 2. What the requirement asks for

- R1 — Ajouter une zone compacte à l’emplacement encadré en rouge.
- R2 — Afficher des images statiques ou des GIF animés.
- R3 — Ne rendre aucun texte ni titre visible depuis le code dans cette zone.
- R4 — Permettre la modification depuis l’interface d’administration existante.
- R5 — Utiliser par défaut des images déjà présentes dans le projet.
- R6* — Conserver un affichage utilisable sur mobile.
- R7* — Permettre l’activation, la désactivation et l’ordre des médias comme pour les bannières existantes.
- R8* — Conserver un texte alternatif accessible, sans l’afficher visuellement.

## 3. Mapping

| ID | Element | Requirement | Verdict | Note |
| :-- | :-- | :-- | :-- | :-- |
| M1 | Deux médias côte à côte | R1, R5 | MATCH | Deux images locales servent de repli initial. |
| M2 | Cartes arrondies | R1 | MATCH | Réutilise les rayons et gouttières de l’accueil. |
| M3 | Texte intégré aux pixels | R2, R3 | PARTIAL | Le site ne superpose aucun texte ; le contenu éventuel appartient au fichier chargé. |
| M4 | Aucun titre de section | R3 | MATCH | Le composant est uniquement un conteneur de médias. |
| M5 | Bande centrale | R1 | MATCH | Insérée dans `centerStage` sous `PromosCarrousel`. |
| M6 | Mobile non montré | R6* | REQUIREMENT-ONLY | Proposition : défilement horizontal par glissement, un média visible par écran. |
| M7 | États non montrés | R4, R7*, R8* | REQUIREMENT-ONLY | Réutilisation des états et contrôles du gestionnaire de bannières. |

## 4. Cut from the mockup

| ID | Element | Reason for cut |
| :-- | :-- | :-- |
| M3 | Reproduction HTML des titres, pastilles et boutons | Interdit par R3 ; ces éléments peuvent uniquement faire partie du fichier média. |
| — | Grand fond décoratif autour des deux cartes | La zone demandée doit rester compacte et s’intégrer à la grille existante. |

## 5. Gaps — required but not designed

- Mobile : une piste horizontale native avec `scroll-snap`, sans lecture automatique, conserve une faible hauteur et accepte le geste tactile.
- Fichier absent ou API indisponible : deux créations existantes du dépôt sont affichées par défaut.
- Administration : un quatrième emplacement est ajouté au gestionnaire de bannières, avec les mêmes actions publier, désactiver, ordonner, remplacer et supprimer.
- Accessibilité : le lien enveloppant le média reçoit le libellé alternatif administré ; aucun texte n’est rendu visuellement.
- GIF : détection par signature, dimensions lues depuis l’en-tête et stockage avec le MIME réel.

## 6. Build plan

### Phase 1 — Contrat média
- [x] **Ajouter l’emplacement `media_accueil` et le format GIF** — aligner DTO, SQL, stockage, sérialisation et documentation.
  - Files: `BackendKati/src/vitrine/*`, `BackendKati/src/commun/images/dimensions.ts`, `BackendKati/src/stockage/*`, `BackendKati/sql/vitrine.sql`
  - Reuses: CRUD et ordre des bannières
  - Serves: R2, R4, R7, R8
  - Done when: une image ou un GIF peut être créé, publié et relu sous `media_accueil`.

### Phase 2 — Administration
- [x] **Exposer le nouvel emplacement dans Contenu > Bannières** — étendre types, validation, filtres, groupes et compteurs.
  - Files: `adminkati/app/types/api/vitrine.ts`, `adminkati/app/schemas/banniere.ts`, `adminkati/app/components/content/*`
  - Reuses: `BannerForm`, `BannerGroup`, `BannerArtworkField`
  - Serves: R4, R7, R8
  - Done when: un gestionnaire autorisé peut charger, ordonner, désactiver et remplacer les médias.

### Phase 3 — Vitrine responsive
- [x] **Rendre la zone purement visuelle** — ajouter un composant média sans titre, copie ou bouton HTML.
  - Files: `websitekati/src/lib/banners.ts`, `websitekati/src/components/marketplace/AccueilMediaRail.tsx`, `websitekati/src/components/marketplace/MarketplaceHome.tsx`, `websitekati/src/components/marketplace/marketplace-home-v2.module.css`
  - Reuses: `PublishedBanner`, liens internes et médias locaux
  - Serves: R1, R2, R3, R5, R6, R8
  - Done when: deux médias apparaissent sur desktop et défilent au toucher sur mobile, sans texte visible produit par le composant.

### Phase 4 — Vérification
- [x] **Tester contrats, administration et rendu** — tests ciblés, typechecks/builds et inspection desktop/mobile.
  - Serves: R1–R8
  - Done when: les suites ciblées passent et les captures ne montrent ni débordement ni espace excessif.

## 7. Data contracts

- Contrat existant étendu : `emplacement: "principal" | "promo" | "pub_accueil" | "media_accueil"`.
- Téléversement multipart existant : `large` obligatoire, `mobile` facultatif, avec JPEG/PNG/WebP/GIF.
- Lecture publique existante : `GET /v1/vitrine/bannieres`; le client sépare `media_accueil` dans `mediasAccueil`.
- Aucun nouvel endpoint ni nouvelle dépendance.

## 8. Test plan

- Backend : validation du quatrième emplacement, lecture des dimensions GIF, MIME et stockage, ordre indépendant.
- Admin : option visible, groupe distinct, filtre et compteur cohérents, attribut `accept` incluant GIF.
- Vitrine : normalisation et séparation des médias, repli local, absence de copie visible dans le composant.
- Responsive : contrôle visuel desktop et mobile, focus clavier et geste horizontal.

## 9. Risks

- Une contrainte SQL non rejouée en production refuserait le nouvel emplacement ; `vitrine.sql` doit rester idempotent et être exécuté au déploiement.
- Les GIF volumineux peuvent coûter cher sur mobile ; la limite existante de 15 Mo reste appliquée et la variante mobile demeure recommandée.
- Le repli local réapparaît si aucun média administré actif n’est renvoyé ; ce comportement protège l’espace demandé mais doit rester documenté.

## 10. Needs a decision

Aucune décision bloquante. Le comportement retenu est : deux cartes sur desktop, une piste tactile sur mobile, et deux médias locaux par défaut jusqu’à publication depuis l’administration.
