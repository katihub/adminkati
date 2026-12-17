export type StatutRemiseCaisse = "ouverte" | "comptee" | "litige" | "validee"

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

interface CaisseRecordBase {
  id: string
  porteurId: string
  journee: string
  statut: StatutRemiseCaisse
  montantAttendu: number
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
  ecarts: CaisseEcart[]
  _count: { encaissements: number }
}

/** Mirrors `src/caisse/caisse.service.ts:309-326` in NowTech-backend-. */
export interface CaisseDetail extends CaisseRecordBase {
  ecarts: CaisseEcart[]
  encaissements: CaisseEncaissement[]
}

/** Mirrors the bare `remiseCaisse.update` returned by `compter` and `valider`. */
export interface CaisseMutationResult extends CaisseRecordBase {}

export interface CaisseEncours {
  porteurId: string
  _sum: { montantAttendu: number | null }
  _count: { _all: number }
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

export interface CaisseTransactionsPage {
  elements: CaisseTransaction[]
  pagination: { page: number; parPage: number; total: number }
  compteurs: Record<CaisseTransactionStatus, number>
  montantsConfirmes: number
  boutiques: Array<{
    id: string
    nom: string
    soldeDisponibleFcfa: number
    soldeGeleFcfa: number
  }>
  moyens: string[]
  fournisseurs: string[]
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
