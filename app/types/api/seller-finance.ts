import type { TypeCompteFinancier, TypeTransactionFinanciere } from "./marketplace-finance"

export interface SellerFinanceLedgerFilters {
  type?: TypeTransactionFinanciere
  compte?: TypeCompteFinancier
  sens?: "debit" | "credit"
  dateDebut?: string
  dateFin?: string
  montantMinFcfa?: number
  montantMaxFcfa?: number
  recherche?: string
  page?: number
  taille?: number
}

/** BackendKati/src/marketplace/finance/finance-vendeur.service.ts — lireComptesBoutique. */
export interface SellerFinanceSummary {
  boutique: { id: string; nom: string }
  soldes: { disponibleFcfa: number; geleFcfa: number; geleCommandesFcfa?: number }
  transactionsTotal: number
  transactionsPage: number
  transactionsTaille: number
  transactions: Array<{
    id: string
    cleIdempotence: string
    type: TypeTransactionFinanciere
    libelle: string
    creeLe: string
    sousCommandeId: string | null
    ecritures: Array<{ sens: string; compte: string; montantFcfa: number; libelle: string | null }>
  }>
  destinations: Array<{ id: string; type: string; expireLe: string | null }>
}

export interface SellerFinanceOverview {
  total: number
  page: number
  taille: number
  totaux: {
    totalDuFcfa: number
    disponibleFcfa: number
    geleFcfa: number
    geleCommandesFcfa?: number
    commandesConfirmeesPayeesFcfa: number
    retraitsEffectuesFcfa: number
    soldeCommandesFcfa: number
    demandesEnAttente: number
    reversementsAInitier: number
    reversementsEnCours: number
    rapprochementsRequis: number
  }
  boutiques: Array<{
    id: string
    nom: string
    vendeur: { nomLegal: string }
    soldes: { totalDuFcfa: number; disponibleFcfa: number; geleFcfa: number; geleCommandesFcfa?: number }
    commandesConfirmeesPayeesFcfa: number
    retraitsEffectuesFcfa: number
    soldeCommandesFcfa: number
    demandesEnAttente: number
    reversementsAInitier: number
    reversementsEnCours: number
    rapprochementsRequis: number
  }>
}
