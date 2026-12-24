export interface AgencyRouteFee {
  id: string
  villeDepartId: string
  villeDepart: string
  villeArriveeId: string
  villeArrivee: string
  classification: ProductDeliveryClassification
  tauxBps: number
  minimumFcfa: number
  actif: boolean
  creeLe: string
  modifieLe: string
}

export type ProductDeliveryClassification = "leger" | "lourd" | "volumineux" | "sensible"

export interface AgencyRouteFeeInput {
  villeDepartId: string
  villeArriveeId: string
  classification: ProductDeliveryClassification
  tauxBps: number
  minimumFcfa: number
}

export interface AgencyRouteFeeUpdate {
  tauxBps?: number
  minimumFcfa?: number
  actif?: boolean
}
