import { mountSuspended, registerEndpoint } from "@nuxt/test-utils/runtime"
import { flushPromises } from "@vue/test-utils"
import { afterEach, describe, expect, it } from "vitest"
import CashTransactionRegister from "@/components/operations/CashTransactionRegister.vue"

const transactions = {
  elements: [],
  pagination: { page: 1, parPage: 50, total: 0 },
  compteurs: { confirmee: 0, attente: 0, echec: 0 },
  montantsConfirmes: 0,
  fondsArapprocherFcfa: 0,
  boutiques: [],
  collectesParComptoir: [
    { comptoir: "Akwa", nombreEncaissements: 2, montantEspecesFcfa: 12_500 },
    { comptoir: null, nombreEncaissements: 1, montantEspecesFcfa: 5_000 },
  ],
  moyens: ["especes"],
  fournisseurs: [],
}

describe("cash transaction register", () => {
  afterEach(() => useNuxtApp().$queryClient.clear())

  it("shows cash collected by counter separately from seller balances", async () => {
    const cleanup = registerEndpoint("/api/v1/caisses/transactions", {
      method: "GET",
      handler: () => transactions,
    })

    const wrapper = await mountSuspended(CashTransactionRegister)
    await flushPromises()

    const summary = wrapper.get("[data-testid='counter-cash-summary']")
    expect(summary.text()).toContain("Akwa")
    expect(summary.text()).toContain("12,500")
    expect(summary.text()).toContain("Collections: 2")
    expect(summary.text()).toContain("Unassigned counter (historical)")
    expect(summary.text()).toContain("5,000")
    expect(summary.text()).toContain("not the amount still physically held there")

    cleanup()
    wrapper.unmount()
  })
})
