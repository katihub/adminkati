export type StatutRemiseCaisse = "ouverte" | "declaree" | "comptee" | "litige" | "validee" | "deposee" | "cloturee"

export interface CaisseEcart {
  id: string
  remiseCaisseId: string
  montant: number
  motif: string
  commentaire: string | null
  arbitrePar: string
  creeLe: string
}

export interface CaisseEncaissement {
  id: string
  commandeId: string
  montant: number
  moyen: string
  lieu: string
  encaissePar: string
  remiseCaisseId: string | null
  note: string | null
  creeLe: string
  commande?: { reference: string }
}

export type CaisseListStatus = StatutRemiseCaisse | "attention"

export interface CaisseListFilters {
  page: number
  parPage: number
  statut?: CaisseListStatus
  porteurId?: string
  recherche?: string
  sansLot?: boolean
}

export interface CaisseListPage {
  elements: CaisseListItem[]
  pagination: { page: number; parPage: number; total: number }
}

interface CaisseRecordBase {
  id: string
  porteurId: string
  journee: string
  statut: StatutRemiseCaisse
  lotCaisseId: string | null
  montantAttendu: number
  montantDeclare: number | null
  montantCompte: number | null
  ecart: number | null
  compteePar: string | null
  compteeLe: string | null
  valideePar: string | null
  valideeLe: string | null
  note: string | null
  creeLe: string
}

/** Mirrors `src/caisse/caisse.service.ts:299-305` in NowTech-backend-. */
export interface CaisseListItem extends CaisseRecordBase {
  porteurNom: string | null
  ecarts: CaisseEcart[]
  _count: { encaissements: number }
}

/** Mirrors `src/caisse/caisse.service.ts:309-326` in NowTech-backend-. */
export interface CaisseDetail extends CaisseRecordBase {
  porteurNom: string | null
  ecarts: CaisseEcart[]
  encaissements: CaisseEncaissement[]
}

/** Mirrors the bare `remiseCaisse.update` returned by `compter` and `valider`. */
export interface CaisseMutationResult extends CaisseRecordBase {}

export interface CaisseEncours {
  porteurId: string
  porteurNom: string | null
  montantEnCoursFcfa: number
  nombreCaisses: number
}

export interface CaisseCountInput {
  montantCompte: number
  note?: string
}
export interface CaisseDiscrepancyInput {
  montant: number
  motif: string
  commentaire?: string
}
export interface CaisseCountResult extends CaisseMutationResult {}
export interface CaisseDiscrepancyResult extends CaisseEcart {}
export interface CaisseValidationResult extends CaisseMutationResult {
  /** Present only when the already-validated branch returns its loaded ecarts. */
  ecarts?: CaisseEcart[]
}

export type StatutLotCaisse = "ouvert" | "scelle" | "depose" | "litige" | "cloture"

interface CaisseLotBase {
  id: string
  reference: string
  numeroScelle: string
  statut: StatutLotCaisse
  montantAttendu: number
  montantCompte: number
  montantDepose: number | null
  ecartDepot: number | null
  referenceDepot: string | null
  motifEcart: string | null
  creePar: string
  creeParNom: string | null
  deposePar: string | null
  deposeParNom: string | null
  arbitrePar: string | null
  arbitreParNom: string | null
  scelleLe: string
  deposeLe: string | null
  clotureLe: string | null
  creeLe: string
}

export interface CaisseLotListItem extends CaisseLotBase {
  nombreCaisses: number
}

export interface CaisseLotDetail extends CaisseLotBase {
  remises: Array<Omit<CaisseDetail, "encaissements">>
}

export interface CaisseLotMutationResult {
  id: string
}

export interface CaisseLotsPage {
  elements: CaisseLotListItem[]
  pagination: { page: number; parPage: number; total: number }
}

export interface CaisseLotsFilters {
  page: number
  parPage: number
  statut?: StatutLotCaisse
}

export interface CreerLotCaisseInput {
  caisseIds: string[]
  numeroScelle: string
}

export interface DeposerLotCaisseInput {
  montantDepose: number
  referenceDepot: string
  motifEcart?: string
}

export type CaisseTransactionStatus = "confirmee" | "attente" | "echec"

export interface CaisseTransactionFilters {
  statut: CaisseTransactionStatus
  boutiqueId: string | null
  moyen: string | null
  fournisseur: string | null
  recherche: string | null
  du: string | null
  au: string | null
  page: number
  parPage: number
}

export interface CaisseTransaction {
  id: string
  source: "passerelle" | "encaissement"
  statut: CaisseTransactionStatus
  statutDetail: string
  montant: number
  moyen: string
  operateur: string | null
  fournisseur: string | null
  creeLe: string
  reference: string
  commandeId: string | null
  client: { nom: string | null; courriel: string | null; telephone: string | null }
  boutiques: Array<{ id: string; nom: string }>
  produits: Array<{ nom: string; quantite: number; boutique: string | null }>
  remboursements: Array<{ id: string; reference: string; libelle: string; date: string; montant: number }>
}

export interface CaisseSellerOrder {
  reference: string
  commande: string
  statut: string
  produitsFcfa: number
  commissionFcfa: number
  livraisonFcfa: number
  netFcfa: number
  etat: "gele" | "libere" | "annule" | "a_verifier"
}

export interface CaisseTransactionsPage {
  elements: CaisseTransaction[]
  pagination: { page: number; parPage: number; total: number }
  compteurs: Record<CaisseTransactionStatus, number>
  montantsConfirmes: number
  fondsArapprocherFcfa: number
  paiementsClientsConfirmesTotalFcfa: number
  paiementsClientsAttribuesFcfa: number
  paiementsClientsNonAttribuesFcfa: number
  reversementsManuelsTotalFcfa: number
  positionNetteFluxSuivisFcfa: number
  boutiques: Array<{
    id: string
    nom: string
    soldeDisponibleFcfa: number
    soldeGeleFcfa: number
    geleCommandesFcfa?: number
    reverseTotalFcfa?: number
    commandesVendeur?: CaisseSellerOrder[]
    soldeTotalFcfa: number
    paiementsClientsConfirmesFcfa: number
    reversementsManuelsFcfa: number
    netApresReversementsManuelsFcfa: number
  }>
  collectesParComptoir: Array<{
    comptoir: string | null
    nombreEncaissements: number
    montantEspecesFcfa: number
  }>
  moyens: string[]
  fournisseurs: string[]
}

export interface CaisseSellerPayoutFilters {
  boutiqueId: string | null
  moyen: string | null
  recherche: string | null
  du: string | null
  au: string | null
  page: number
  parPage: number
}

export interface CaisseSellerPayoutPage {
  elements: Array<{
    id: string
    reference: string
    boutique: { id: string; nom: string }
    montantFcfa: number
    mode: string | null
    motif: string | null
    reverseLe: string
  }>
  pagination: { page: number; parPage: number; total: number }
  resume: { nombre: number; montantFcfa: number }
}

export interface CaisseShopLedgerFilters {
  du: string | null
  au: string | null
  recherche: string | null
  page: number
  parPage: number
}

export interface CaisseShopLedgerPage {
  boutique: {
    id: string
    nom: string
    soldeDisponibleFcfa: number
    soldeGeleFcfa: number
  }
  mouvements: Array<{
    id: string
    type: string
    reference: string
    libelle: string
    creeLe: string
    commandeId: string | null
    sousCommandeId: string | null
    deltaDisponibleFcfa: number
    deltaGeleFcfa: number
    soldeDisponibleApresFcfa: number
    soldeGeleApresFcfa: number
    ecritures: Array<{
      sens: string
      compte: string
      montantFcfa: number
      libelle: string | null
    }>
  }>
  pagination: { page: number; parPage: number; total: number }
}
