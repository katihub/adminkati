import { mountSuspended, registerEndpoint } from "@nuxt/test-utils/runtime"
import { flushPromises } from "@vue/test-utils"
import { getQuery } from "h3"
import { afterEach, describe, expect, it } from "vitest"
import CashSellerPayoutHistory from "@/components/operations/CashSellerPayoutHistory.vue"

describe("manual seller payout history", () => {
  afterEach(() => useNuxtApp().$queryClient.clear())

  it("shows completed manual payouts with their shop, method, amount, and filtered total", async () => {
    let filters: Record<string, unknown> = {}
    const cleanup = registerEndpoint("/api/v1/caisses/reversements-vendeurs", {
      method: "GET",
      handler: event => {
        filters = getQuery(event)
        return {
          elements: [
            {
              id: "payout-1",
              reference: "MOMO-123",
              boutique: { id: "shop-1", nom: "JDZ Shop" },
              montantFcfa: 8_000,
              mode: "mobile_money",
              motif: "Paiement vendeur",
              reverseLe: "2026-12-01T10:00:00.000Z",
            },
            {
              id: "old",
              reference: "RET-OLD",
              boutique: { id: "shop-1", nom: "JDZ Shop" },
              montantFcfa: 1000,
              mode: null,
              motif: null,
              reverseLe: "2026-09-01T10:00:00.000Z",
            },
          ],
          pagination: { page: 1, parPage: 25, total: 2 },
          resume: { nombre: 2, montantFcfa: 9_000 },
        }
      },
    })

    const wrapper = await mountSuspended(CashSellerPayoutHistory)
    await flushPromises()

    const history = wrapper.get("[data-testid='seller-payout-history']")
    expect(history.text()).toContain("JDZ Shop")
    expect(history.text()).toContain("MOMO-123")
    expect(history.text()).toContain("Mobile money")
    expect(history.text()).toContain("Paiement vendeur")
    expect(history.text().replaceAll(/\D/g, "")).toContain("8000")
    expect(filters.du || filters.au).toBeFalsy()
    expect(history.text()).toContain("Payouts: 2")
    expect(history.text()).toContain("Not recorded")
    expect(history.text().replaceAll(/\D/g, "")).toContain("9000")

    cleanup()
    wrapper.unmount()
  })
})
