import type { LocalityCity } from "@/types/api/localities"
import { useMutation, useQuery, useQueryClient } from "@tanstack/vue-query"
import { apiQueryKeys } from "@/utils/api-query-keys"

/** Fixed-price local delivery modes. Agency routes use their own percentage grid. */
export type DeliveryMode = "katihub" | "vendeur"
export type ProductDeliveryClassification = "leger" | "lourd" | "volumineux" | "sensible"
export type DeliveryRateNature = "fixe" | "pourcentage"
export const DELIVERY_RATE_NATURE = {
  fixe: "fixe",
  pourcentage: "pourcentage",
} as const satisfies Record<"fixe" | "pourcentage", DeliveryRateNature>

export interface DeliveryFee {
  id: string
  quartierId: string
  quartier: string
  ville: string
  mode: DeliveryMode
  montantFcfa: number
  classification: ProductDeliveryClassification
  natureTarif: DeliveryRateNature
  pourcentageBps: number
  gratuitDesFcfa: number | null
  actif: boolean
  creeLe: string
  modifieLe: string
}

export interface DeliveryFeeInput {
  quartierId: string
  mode: DeliveryMode
  montantFcfa: number
  classification: ProductDeliveryClassification
  natureTarif: DeliveryRateNature
  pourcentageBps?: number
  gratuitDesFcfa?: number
}

export interface DeliveryFeeUpdate {
  montantFcfa?: number
  classification?: ProductDeliveryClassification
  natureTarif?: DeliveryRateNature
  pourcentageBps?: number
  /** `null` removes the free-delivery threshold. */
  gratuitDesFcfa?: number | null
  actif?: boolean
}

/** KatiHub's delivery fee grid, inactive tariffs included (direction only). */
export function useDeliveryFees() {
  const apiFetch = useApiFetch()
  return useQuery<DeliveryFee[]>({
    queryKey: apiQueryKeys.deliveryFees.admin,
    queryFn: () => apiFetch("/marketplace/livraison/tarifs/administration"),
  })
}

export function useDeliveryFeeLocalities() {
  const apiFetch = useApiFetch()
  return useQuery<LocalityCity[]>({
    queryKey: apiQueryKeys.localities.admin,
    queryFn: () => apiFetch("/marketplace/localites/administration"),
  })
}

export function useDeliveryFeeMutations() {
  const apiWrite = useApiWrite()
  const queryClient = useQueryClient()
  const invalidate = () => queryClient.invalidateQueries({ queryKey: apiQueryKeys.deliveryFees.all })
  const create = useMutation({
    mutationFn: (body: DeliveryFeeInput) => apiWrite("/marketplace/livraison/tarifs", { method: "POST", body }),
    onSuccess: invalidate,
  })
  const update = useMutation({
    mutationFn: ({ id, body }: { id: string; body: DeliveryFeeUpdate }) =>
      apiWrite(`/marketplace/livraison/tarifs/${encodeURIComponent(id)}`, { method: "PATCH", body }),
    onSuccess: invalidate,
  })
  const remove = useMutation({
    mutationFn: (id: string) =>
      apiWrite(`/marketplace/livraison/tarifs/${encodeURIComponent(id)}`, { method: "DELETE" }),
    onSuccess: invalidate,
  })
  return { create, update, remove }
}
