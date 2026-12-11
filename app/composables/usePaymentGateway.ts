import type {
  PaymentAttemptState,
  PaymentAttemptsPage,
  PaymentGatewayCertification,
  PaymentIntegrator,
  PaymentIntegratorSettings,
  PaymentOperator,
  PaymentOperatorSettings,
} from "@/types/api/payment-gateway"
import type { MaybeRefOrGetter } from "vue"
import { useMutation, useQuery, useQueryClient } from "@tanstack/vue-query"
import { computed, toValue } from "vue"
import { apiQueryKeys } from "@/utils/api-query-keys"

const BASE = "/paiements"

/** The legacy Kratospay certification endpoint never returns its credentials. */
export function usePaymentGatewayCertification() {
  const apiFetch = useApiFetch()
  return useQuery<PaymentGatewayCertification>({
    queryKey: apiQueryKeys.paymentGateway.certification,
    queryFn: () => apiFetch(`${BASE}/kratospay/certification`),
  })
}

export function usePaymentAttempts(state: MaybeRefOrGetter<PaymentAttemptState>) {
  const apiFetch = useApiFetch()
  const etat = computed(() => toValue(state))
  return useQuery<PaymentAttemptsPage>({
    queryKey: computed(() => apiQueryKeys.paymentGateway.attempts(etat.value)),
    queryFn: () => apiFetch(`${BASE}/transactions`, { query: { etat: etat.value } }),
  })
}

/** Asks the attempt's original provider for its status, and applies the answer. */
export function useCheckPaymentAttempt() {
  const apiWrite = useApiWrite()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (transId: string) =>
      apiWrite<{ encaisse: boolean; statut: string; motif?: string }>(
        `${BASE}/transactions/${encodeURIComponent(transId)}/consultation`,
        { method: "POST" },
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: apiQueryKeys.paymentGateway.all }),
  })
}

export function usePaymentOperators() {
  const apiFetch = useApiFetch()
  return useQuery<PaymentOperatorSettings>({
    queryKey: apiQueryKeys.paymentGateway.operators,
    queryFn: () => apiFetch("/paiements/operateurs"),
  })
}

export function useUpdatePaymentOperator() {
  const apiWrite = useApiWrite()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ operateur, actif }: { operateur: PaymentOperator; actif: boolean }) =>
      apiWrite(`/paiements/operateurs/${operateur}`, { method: "PUT", body: { operateur, actif } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: apiQueryKeys.paymentGateway.operators }),
  })
}

export function usePaymentIntegrators() {
  const apiFetch = useApiFetch()
  return useQuery<PaymentIntegratorSettings>({
    queryKey: apiQueryKeys.paymentGateway.integrators,
    queryFn: () => apiFetch("/paiements/integrateurs"),
  })
}

export function useUpdatePaymentIntegrators() {
  const apiWrite = useApiWrite()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (settings: {
      fournisseurParDefaut: PaymentIntegrator
      fournisseurs: PaymentIntegratorSettings["fournisseurs"]
    }) => apiWrite<PaymentIntegratorSettings>("/paiements/integrateurs", { method: "PUT", body: settings }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: apiQueryKeys.paymentGateway.integrators }),
  })
}
