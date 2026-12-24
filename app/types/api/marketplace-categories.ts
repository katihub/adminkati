export type WarrantyUnit = "mois" | "annees"
export type ProductDeliveryClassification = "leger" | "lourd" | "volumineux" | "sensible"

/** The warranty that applies to a node: its own, or its parent's when `heritee`. */
export interface CategoryWarranty {
  mois: number
  unite: WarrantyUnit
  heritee: boolean
  libelle: string
}

export interface MarketplaceSubcategory {
  id: string
  nom: string
  slug: string
  parentId: string
  garantieMinimaleMois: number | null
  uniteGarantie: WarrantyUnit
  ordre: number
  active: boolean
  produits: number
  garantie: CategoryWarranty
  /** The variant attributes offered to the category's products; empty on a sub-category means inherited. */
  attributsVariante: string[]
  /** KatiHub installs the category's products, at a fixed price per order. */
  installationActive: boolean
  installationPrixFcfa: number | null
  classificationLivraison: ProductDeliveryClassification
  sousCategories: MarketplaceSubcategory[]
}

export interface MarketplaceCategory extends Omit<MarketplaceSubcategory, "parentId"> {
  parentId: null
}

export interface CategoryWarrantyInput {
  valeur: number
  unite: WarrantyUnit
}

export interface CreateCategoryInput {
  nom: string
  parentId?: string
  garantie?: CategoryWarrantyInput
  ordre?: number
  attributsVariante?: string[]
  classificationLivraison?: ProductDeliveryClassification
}

export interface UpdateCategoryInput {
  nom?: string
  /** `null` on a sub-category: inherit the parent's warranty again. */
  garantie?: CategoryWarrantyInput | null
  ordre?: number
  active?: boolean
  attributsVariante?: string[]
  installationActive?: boolean
  /** `null` removes the price (installation must then be off). */
  installationPrixFcfa?: number | null
  classificationLivraison?: ProductDeliveryClassification
}
