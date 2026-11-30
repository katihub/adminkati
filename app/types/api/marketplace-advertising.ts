export interface AdvertisingSettings {
  actif: boolean
  prixParOffreJourFcfa: number
  minimumOffres: number
  maximumOffres: number
  maximumAfficheesAccueil: number
}

export interface AdvertisingCampaign {
  id: string
  statut: string
  statutAffiche: string
  dateDebut: string
  dateFin: string
  nombreJours: number
  totalFcfa: number
  motifSuspension: string | null
  boutique: { nom: string; slug: string }
  offres: Array<{ offre: { id: string; titre: string | null; produit: { nom: string } } }>
  remboursement: { statut: string; montantFcfa: number } | null
}

export interface AdvertisingAdministration {
  reglages: AdvertisingSettings
  indicateurs: { actives: number; programmees: number; attentePaiement: number; revenuFcfa: number }
  campagnes: AdvertisingCampaign[]
}
