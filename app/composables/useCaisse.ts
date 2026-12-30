import type {
  CaisseCountInput,
  CaisseCountResult,
  CaisseDetail,
  CaisseDiscrepancyInput,
  CaisseDiscrepancyResult,
  CaisseEncours,
  CaisseListFilters,
  CaisseListPage,
  CaisseLotDetail,
  CaisseLotMutationResult,
  CaisseLotsFilters,
  CaisseLotsPage,
  CaisseShopLedgerFilters,
  CaisseShopLedgerPage,
  CaisseSellerPayoutFilters,
  CaisseSellerPayoutPage,
  CaisseTransactionFilters,
  CaisseTransactionsPage,
  CaisseValidationResult,
  CreerLotCaisseInput,
  DeposerLotCaisseInput,
} from "@/types/api/caisse"
import type { MaybeRefOrGetter } from "vue"
import { useMutation, useQuery, useQueryClient } from "@tanstack/vue-query"
import { computed, toValue } from "vue"
import { apiQueryKeys } from "@/utils/api-query-keys"

export function useCaisse(id: MaybeRefOrGetter<string>) {
  const apiFetch = useApiFetch()
  const caisseId = computed(() => toValue(id))
  return useQuery<CaisseDetail>({
    queryKey: computed(() => apiQueryKeys.caisse.detail(caisseId.value)),
    queryFn: () => apiFetch<CaisseDetail>(`/caisses/${encodeURIComponent(caisseId.value)}`),
    enabled: computed(() => Boolean(caisseId.value)),
  })
}

export function useCaisses(filters: MaybeRefOrGetter<CaisseListFilters> = { page: 1, parPage: 50 }) {
  const apiFetch = useApiFetch()
  const selected = computed(() => toValue(filters))
  return useQuery<CaisseListPage>({
    queryKey: computed(() => apiQueryKeys.caisse.list(selected.value)),
    queryFn: () => apiFetch<CaisseListPage>("/caisses", { query: { ...selected.value } }),
  })
}

export function useCaisseLots(filters: MaybeRefOrGetter<CaisseLotsFilters>) {
  const apiFetch = useApiFetch()
  const selected = computed(() => toValue(filters))
  return useQuery<CaisseLotsPage>({
    queryKey: computed(() => apiQueryKeys.caisse.lots(selected.value)),
    queryFn: () => apiFetch<CaisseLotsPage>("/caisses/lots", { query: selected.value }),
  })
}

export function useCaisseLot(id: MaybeRefOrGetter<string | null>) {
  const apiFetch = useApiFetch()
  const selectedId = computed(() => toValue(id))
  return useQuery<CaisseLotDetail>({
    queryKey: computed(() => apiQueryKeys.caisse.lot(selectedId.value)),
    queryFn: () => {
      const lotId = selectedId.value
      if (!lotId) throw new Error("Un lot doit être sélectionné pour lire son détail.")
      return apiFetch<CaisseLotDetail>(`/caisses/lots/${encodeURIComponent(lotId)}`)
    },
    enabled: computed(() => Boolean(selectedId.value)),
  })
}

export function useCaisseEncours() {
  const apiFetch = useApiFetch()
  return useQuery<CaisseEncours[]>({
    queryKey: apiQueryKeys.caisse.encours,
    queryFn: () => apiFetch<CaisseEncours[]>("/caisses/encours"),
  })
}

export function useCaisseTransactions(filters: MaybeRefOrGetter<CaisseTransactionFilters>) {
  const apiFetch = useApiFetch()
  const selected = computed(() => toValue(filters))
  return useQuery<CaisseTransactionsPage>({
    queryKey: computed(() => apiQueryKeys.caisse.transactions(selected.value)),
    queryFn: () => apiFetch<CaisseTransactionsPage>("/caisses/transactions", { query: selected.value }),
  })
}

export function useCaisseSellerPayouts(filters: MaybeRefOrGetter<CaisseSellerPayoutFilters>) {
  const apiFetch = useApiFetch()
  const selected = computed(() => toValue(filters))
  return useQuery<CaisseSellerPayoutPage>({
    queryKey: computed(() => apiQueryKeys.caisse.sellerPayouts(selected.value)),
    refetchOnMount: "always",
    queryFn: () => apiFetch<CaisseSellerPayoutPage>("/caisses/reversements-vendeurs", { query: selected.value }),
  })
}

export function useCaisseShopLedger(
  shopId: MaybeRefOrGetter<string | null>,
  filters: MaybeRefOrGetter<CaisseShopLedgerFilters>,
) {
  const apiFetch = useApiFetch()
  const selectedShopId = computed(() => toValue(shopId))
  const selected = computed(() => toValue(filters))
  return useQuery<CaisseShopLedgerPage>({
    queryKey: computed(() => apiQueryKeys.caisse.shopLedger(selectedShopId.value, selected.value)),
    queryFn: () => {
      const id = selectedShopId.value
      if (!id) throw new Error("Une boutique doit être sélectionnée pour lire son registre.")
      return apiFetch<CaisseShopLedgerPage>(`/caisses/transactions/boutiques/${encodeURIComponent(id)}/registre`, {
        query: selected.value,
      })
    },
    enabled: computed(() => Boolean(selectedShopId.value)),
  })
}

export function useCaisseMutations() {
  const apiWrite = useApiWrite()
  const queryClient = useQueryClient()
  const invalidate = async (id?: string) => {
    await queryClient.invalidateQueries({ queryKey: apiQueryKeys.caisse.all })
    if (id) await queryClient.invalidateQueries({ queryKey: apiQueryKeys.caisse.detail(id) })
    await queryClient.invalidateQueries({ queryKey: apiQueryKeys.orders.all })
  }

  const count = useMutation<CaisseCountResult, Error, { id: string; input: CaisseCountInput }>({
    mutationFn: ({ id, input }) => apiWrite(`/caisses/${id}/compter`, { method: "POST", body: input }),
    onSuccess: (_data, variables) => invalidate(variables.id),
  })
  const nameDiscrepancy = useMutation<CaisseDiscrepancyResult, Error, { id: string; input: CaisseDiscrepancyInput }>({
    mutationFn: ({ id, input }) => apiWrite(`/caisses/${id}/ecart`, { method: "POST", body: input }),
    onSuccess: (_data, variables) => invalidate(variables.id),
  })
  const validate = useMutation<CaisseValidationResult, Error, string>({
    mutationFn: id => apiWrite(`/caisses/${id}/valider`, { method: "POST" }),
    onSuccess: (_data, id) => invalidate(id),
  })
  return { count, nameDiscrepancy, validate }
}

export function useCaisseLotMutations() {
  const apiWrite = useApiWrite()
  const queryClient = useQueryClient()
  const invalidate = async () => queryClient.invalidateQueries({ queryKey: apiQueryKeys.caisse.all })

  const create = useMutation<CaisseLotMutationResult, Error, CreerLotCaisseInput>({
    mutationFn: body => apiWrite<CaisseLotMutationResult>("/caisses/lots", { method: "POST", body }),
    onSuccess: invalidate,
  })
  const deposit = useMutation<CaisseLotMutationResult, Error, { id: string; input: DeposerLotCaisseInput }>({
    mutationFn: ({ id, input }) =>
      apiWrite<CaisseLotMutationResult>(`/caisses/lots/${encodeURIComponent(id)}/depot`, {
        method: "POST",
        body: input,
      }),
    onSuccess: invalidate,
  })
  const arbitrate = useMutation<CaisseLotMutationResult, Error, { id: string; decision: string }>({
    mutationFn: ({ id, decision }) =>
      apiWrite<CaisseLotMutationResult>(`/caisses/lots/${encodeURIComponent(id)}/arbitrage`, {
        method: "POST",
        body: { decision },
      }),
    onSuccess: invalidate,
  })

  return { create, deposit, arbitrate }
}
