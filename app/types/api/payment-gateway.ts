/** Mirrors `src/paiements/kratospay/kratospay.client.ts` (certification) and `paiements.service.ts` (lister). */
export interface PaymentGatewayCertification {
  pret: boolean
  base: string | null
  environnement: "test" | "production" | null
  notificationsSignees: boolean
  consultationStatut: boolean
  erreurs: string[]
}

export type PaymentAttemptState = "attente" | "echec" | "tous"

export interface PaymentAttempt {
  transId: string
  fournisseur?: string
  statut: "CREATED" | "PENDING" | "SUCCESSFUL" | "FAILED" | "EXPIRED" | "UNRECOVERABLE"
  montant: number
  operateur: string | null
  telephone: string | null
  demandeLe: string
  derniereVerificationLe: string | null
  prochaineVerificationLe: string | null
  tentativesVerification: number
  objet: { type: "commande" | "versement" | "livraison"; reference: string | null }
}

export interface PaymentAttemptsPage {
  compteurs: { attente: number; echec: number; reussis: number }
  elements: PaymentAttempt[]
}

export type PaymentOperator = "orange" | "mtn"
export interface PaymentOperatorSettings {
  operateurs: Record<PaymentOperator, boolean>
}

export type PaymentIntegrator = "keypay" | "kratospay"

export interface PaymentIntegratorSettings {
  fournisseurParDefaut: PaymentIntegrator
  fournisseurs: Record<
    PaymentIntegrator,
    {
      actif: boolean
      pret: boolean
      certification: {
        erreurs: string[]
        environnement: "production" | "test" | null
      }
    }
  >
}
