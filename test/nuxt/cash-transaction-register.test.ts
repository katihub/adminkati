import { mountSuspended, registerEndpoint } from "@nuxt/test-utils/runtime"
import { flushPromises } from "@vue/test-utils"
import { afterEach, describe, expect, it, onTestFinished } from "vitest"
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

async function mountBalances() {
  const order = {
    reference: "SC-42",
    commande: "CM-42",
    statut: "confirmee",
    produitsFcfa: 20_000,
    commissionFcfa: 3_700,
    livraisonFcfa: 700,
    netFcfa: 17_000,
    etat: "gele",
  }
  const empty = {
    id: "empty",
    nom: "Inactive Store",
    soldeDisponibleFcfa: 0,
    soldeGeleFcfa: 0,
    soldeTotalFcfa: 0,
    paiementsClientsConfirmesFcfa: 0,
    reversementsManuelsFcfa: 0,
    netApresReversementsManuelsFcfa: 0,
    geleCommandesFcfa: 0,
    reverseTotalFcfa: 0,
    commandesVendeur: [],
  }
  const boutiques = [
    {
      ...transactions.boutiques[0],
      soldeGeleFcfa: 1_250,
      soldeTotalFcfa: 3_460,
      geleCommandesFcfa: 17_000,
      reverseTotalFcfa: 221_300,
      commandesVendeur: [
        order,
        { ...order, reference: "SC-43", etat: "libere", statut: "close" },
        { ...order, reference: "SC-44", etat: "annule", statut: "annulee", netFcfa: 0 },
        { ...order, reference: "SC-45", etat: "a_verifier" },
      ],
    },
    empty,
    { ...empty, id: "history", nom: "Previous Store", reverseTotalFcfa: 9_800 },
    { ...empty, id: "other", nom: "Other Store", commandesVendeur: [{ ...order, reference: "SC-99", etat: "annule" }] },
  ]
  const cleanup = registerEndpoint("/api/v1/caisses/transactions", {
    method: "GET",
    handler: () => ({ ...transactions, boutiques }),
  })
  onTestFinished(() => cleanup())
  const wrapper = await mountSuspended(CashTransactionRegister)
  onTestFinished(() => wrapper.unmount())
  await flushPromises()
  return wrapper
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
    const shopBalance = wrapper.get("[data-testid='seller-balance-shop-1']")
    expect(shopBalance.text().replaceAll(/\D/g, "")).toContain("2210")
    expect(shopBalance.text().replaceAll(/\D/g, "")).not.toContain("224500")
    expect(shopBalance.text()).toContain("—")
    expect(wrapper.html().indexOf("confirmed-collections-summary")).toBeLessThan(
      wrapper.html().indexOf("seller-balance-shop-1"),
    )

    cleanup()
    wrapper.unmount()
  })

  it("separates order holds, withdrawal holds, available funds and all payouts from gross customer payments", async () => {
    const wrapper = await mountBalances()
    const balance = wrapper.get("[data-testid='seller-balance-shop-1']").text()
    for (const amount of ["17,000", "1,250", "2,210", "221,300"]) expect(balance).toContain(amount)
    expect(balance).not.toContain("224,500")
    expect(balance).not.toContain("4,500")
  })

  it("keeps historical activity, lets the user include inactive sellers and reports no search results", async () => {
    const wrapper = await mountBalances()
    expect(wrapper.find("[data-testid='seller-balance-empty']").exists()).toBe(false)
    expect(wrapper.get("[data-testid='seller-balance-history']").text()).toContain("Previous Store")
    expect(wrapper.get("[data-testid='seller-balance-other']").text()).toContain("Other Store")
    await wrapper.get("[data-testid='show-empty-shops']").setValue(true)
    expect(wrapper.get("[data-testid='seller-balance-empty']").text()).toContain("Inactive Store")
    await wrapper.get("[data-testid='seller-search']").setValue("missing seller")
    expect(wrapper.get("[data-testid='seller-empty']").text()).not.toBe("")
    expect(wrapper.find("[data-testid='seller-balance-shop-1']").exists()).toBe(false)
  })

  it("shows the selected seller's order breakdown and distinguishes released amounts from cancelled and disputed ones", async () => {
    const wrapper = await mountBalances()
    await wrapper.get("[data-testid='seller-balance-shop-1']").trigger("click")
    await flushPromises()
    const details = wrapper.get("[data-testid='seller-details-shop-1']").text()
    for (const value of [
      "SC-42",
      "CM-42",
      "20,000",
      "3,700",
      "700",
      "17,000",
      "On hold",
      "Released",
      "Cancelled",
      "Needs review",
    ]) {
      expect(details).toContain(value)
    }
    expect(details).not.toContain("SC-99")
  })
})
