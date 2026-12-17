export interface AgencyRouteFee {
  id: string
  villeDepartId: string
  villeDepart: string
  villeArriveeId: string
  villeArrivee: string
  tauxBps: number
  minimumFcfa: number
  actif: boolean
  creeLe: string
  modifieLe: string
}

export interface AgencyRouteFeeInput {
  villeDepartId: string
  villeArriveeId: string
  tauxBps: number
  minimumFcfa: number
}

export interface AgencyRouteFeeUpdate {
  tauxBps?: number
  minimumFcfa?: number
  actif?: boolean
}
