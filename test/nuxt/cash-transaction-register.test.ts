import { mountSuspended, registerEndpoint } from "@nuxt/test-utils/runtime"
import { flushPromises } from "@vue/test-utils"
import { afterEach, describe, expect, it } from "vitest"
import CashTransactionRegister from "@/components/operations/CashTransactionRegister.vue"

const transactions = {
  elements: [],
  pagination: { page: 1, parPage: 50, total: 0 },
  compteurs: { confirmee: 0, attente: 0, echec: 0 },
  montantsConfirmes: 224_500,
  fondsArapprocherFcfa: 0,
  paiementsClientsConfirmesTotalFcfa: 224_500,
  paiementsClientsAttribuesFcfa: 224_500,
  paiementsClientsNonAttribuesFcfa: 0,
  reversementsManuelsTotalFcfa: 220_000,
  positionNetteFluxSuivisFcfa: 4_500,
  boutiques: [
    {
      id: "shop-1",
      nom: "JDZ Shop",
      soldeDisponibleFcfa: 2_210,
      soldeGeleFcfa: 0,
      soldeTotalFcfa: 2_210,
      paiementsClientsConfirmesFcfa: 224_500,
      reversementsManuelsFcfa: 220_000,
      netApresReversementsManuelsFcfa: 4_500,
    },
  ],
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

    const confirmed = wrapper.get("[data-testid='confirmed-collections-summary']")
    expect(confirmed.text().replaceAll(/\D/g, "")).toContain("224500")
    expect(confirmed.text()).toContain("Confirmed gross customer payments in period")
    expect(wrapper.get("[data-testid='reconciliation-balance-summary']").text()).toContain("0")
    const flows = wrapper.get("[data-testid='seller-flows-summary']")
    expect(flows.text().replaceAll(/\D/g, "")).toContain("224500")
    expect(flows.text().replaceAll(/\D/g, "")).toContain("220000")
    expect(flows.text().replaceAll(/\D/g, "")).toContain("4500")
    const shopBalance = wrapper.get("[data-testid='seller-balance-shop-1']")
    expect(shopBalance.text().replaceAll(/\D/g, "")).toContain("2210")
    expect(shopBalance.text().replaceAll(/\D/g, "")).toContain("224500")
    expect(shopBalance.text().replaceAll(/\D/g, "")).toContain("220000")
    expect(wrapper.html().indexOf("confirmed-collections-summary")).toBeLessThan(
      wrapper.html().indexOf("seller-balance-shop-1"),
    )

    cleanup()
    wrapper.unmount()
  })
})
