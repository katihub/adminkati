// fallow-ignore-file code-duplication -- mirrors the established CRUD mutation contract for an independent API resource
import type { AgencyRouteFee, AgencyRouteFeeInput, AgencyRouteFeeUpdate } from "@/types/api/agency-route-fees"
import { useMutation, useQuery, useQueryClient } from "@tanstack/vue-query"
import { apiQueryKeys } from "@/utils/api-query-keys"

export function useAgencyRouteFees() {
  const apiFetch = useApiFetch()
  return useQuery<AgencyRouteFee[]>({
    queryKey: apiQueryKeys.agencyRouteFees.admin,
    queryFn: () => apiFetch("/marketplace/livraison/tarifs-agence/administration"),
  })
}

export function useAgencyRouteFeeMutations() {
  const apiWrite = useApiWrite()
  const queryClient = useQueryClient()
  const invalidate = () => queryClient.invalidateQueries({ queryKey: apiQueryKeys.agencyRouteFees.all })
  const create = useMutation({
    mutationFn: (body: AgencyRouteFeeInput) =>
      apiWrite("/marketplace/livraison/tarifs-agence", { method: "POST", body }),
    onSuccess: invalidate,
  })
  const update = useMutation({
    mutationFn: ({ id, body }: { id: string; body: AgencyRouteFeeUpdate }) =>
      apiWrite(`/marketplace/livraison/tarifs-agence/${encodeURIComponent(id)}`, { method: "PATCH", body }),
    onSuccess: invalidate,
  })
  const remove = useMutation({
    mutationFn: (id: string) =>
      apiWrite(`/marketplace/livraison/tarifs-agence/${encodeURIComponent(id)}`, { method: "DELETE" }),
    onSuccess: invalidate,
  })
  return { create, update, remove }
}
