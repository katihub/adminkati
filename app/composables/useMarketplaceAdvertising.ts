import type { AdvertisingAdministration, AdvertisingSettings } from "@/types/api/marketplace-advertising"
import { useMutation, useQuery, useQueryClient } from "@tanstack/vue-query"

const BASE = "/marketplace/publicites/administration"
const KEY = ["v1", "marketplace", "publicites", "administration"] as const

export function useMarketplaceAdvertising() {
  const apiFetch = useApiFetch()
  return useQuery<AdvertisingAdministration>({ queryKey: KEY, queryFn: () => apiFetch(BASE) })
}

export function useMarketplaceAdvertisingActions() {
  const apiWrite = useApiWrite()
  const queryClient = useQueryClient()
  const refresh = () => queryClient.invalidateQueries({ queryKey: KEY })
  const settings = useMutation({
    mutationFn: (body: AdvertisingSettings) => apiWrite(`${BASE}/reglages`, { method: "PUT", body }),
    onSuccess: refresh,
  })
  const suspend = useMutation({
    mutationFn: ({ id, motif, rembourser }: { id: string; motif: string; rembourser: boolean }) =>
      apiWrite(`${BASE}/${encodeURIComponent(id)}/suspension`, { method: "POST", body: { motif, rembourser } }),
    onSuccess: refresh,
  })
  const reactivate = useMutation({
    mutationFn: (id: string) => apiWrite(`${BASE}/${encodeURIComponent(id)}/reactivation`, { method: "POST" }),
    onSuccess: refresh,
  })
  return { settings, suspend, reactivate }
}
