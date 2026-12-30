import { mountSuspended, registerEndpoint } from "@nuxt/test-utils/runtime"
import { flushPromises } from "@vue/test-utils"
import { afterEach, describe, expect, it, vi } from "vitest"
import SellerFinanceWorkspace from "@/components/operations/SellerFinanceWorkspace.vue"

const cleanups: Array<() => void> = []
afterEach(() => {
  cleanups.splice(0).forEach(cleanup => cleanup())
  document.body.innerHTML = ""
  useNuxtApp().$queryClient.clear()
})

describe("seller finance workspace", () => {
  it("shows ledger balances and allows reconciliation without a PSP transaction id", async () => {
    const reconciled: string[] = []
    cleanups.push(
      registerEndpoint("/api/v1/marketplace/finance/administration/synthese", {
        method: "GET",
        handler: () => ({
          total: 1,
          page: 1,
          taille: 10,
          totaux: {
            totalDuFcfa: 30_000,
            geleCommandesFcfa: 15_000,
            disponibleFcfa: 12_000,
            geleFcfa: 3_000,
            commandesConfirmeesPayeesFcfa: 40_000,
            retraitsEffectuesFcfa: 10_000,
            soldeCommandesFcfa: 30_000,
            demandesEnAttente: 2,
            reversementsAInitier: 3,
            reversementsEnCours: 2,
            rapprochementsRequis: 1,
          },
          boutiques: [
            {
              id: "shop-1",
              nom: "Boutique test",
              vendeur: { nomLegal: "Vendeur test" },
              soldes: { disponibleFcfa: 12_000, geleFcfa: 3_000, geleCommandesFcfa: 15_000, totalDuFcfa: 30_000 },
              commandesConfirmeesPayeesFcfa: 40_000,
              retraitsEffectuesFcfa: 10_000,
              soldeCommandesFcfa: 30_000,
              demandesEnAttente: 2,
              reversementsAInitier: 3,
              reversementsEnCours: 2,
              rapprochementsRequis: 1,
            },
          ],
        }),
      }),
      registerEndpoint("/api/v1/marketplace/finance/retraits", {
        method: "GET",
        handler: () => ({
          total: 1,
          page: 1,
          taille: 20,
          comptesParStatut: { approuve: 1 },
          elements: [
            {
              id: "withdrawal-1",
              reference: "RET-001",
              montantFcfa: 5_000,
              statut: "approuve",
              motifDecision: null,
              referenceExterne: null,
              modeReversementManuel: null,
              preuveStockageCle: null,
              preuveEmpreinteSha256: null,
              preuveMime: null,
              preuveTailleOctets: null,
              creeLe: "2026-12-01T10:00:00.000Z",
              decideLe: null,
              reverseLe: null,
              boutique: { id: "shop-1", nom: "Boutique test", vendeur: { id: "seller-1", nomLegal: "Vendeur test" } },
              documentDestination: null,
              reversementPsp: {
                id: "payout-1",
                referenceInterne: "seller_payout_local",
                transId: null,
                statut: "verification_requise",
                montantFcfa: 5_000,
                telephone: "+237699000001",
                moyen: null,
                raisonEchec: null,
                tentatives: 1,
                initieLe: null,
                confirmeLe: null,
                verifieLe: null,
              },
              piecesJustificatives: [],
            },
          ],
        }),
      }),
      registerEndpoint("/api/v1/marketplace/finance/retraits/withdrawal-1/reversement/rapprocher", {
        method: "POST",
        handler: () => {
          reconciled.push("withdrawal-1")
          return { ok: true }
        },
      }),
    )

    const wrapper = await mountSuspended(SellerFinanceWorkspace, { attachTo: document.body })
    await flushPromises()

    const availableTotal = wrapper.get('[data-testid="seller-finance-available-total"]')
    expect(wrapper.get('[data-testid="seller-finance-due-total"]').text().replaceAll(/\D/g, "")).toBe("30000")
    const shop = wrapper.get('[data-testid="seller-finance-shop-shop-1"]')
    expect(shop.get('[data-testid="shop-due"]').text().replaceAll(/\D/g, "")).toBe("30000")
    expect(shop.get('[data-testid="shop-paid"]').text().replaceAll(/\D/g, "")).toBe("10000")
    expect(availableTotal.text()).toContain(
      new Intl.NumberFormat("fr-CM", { style: "currency", currency: "XAF", maximumFractionDigits: 0 }).format(12_000),
    )
    expect(wrapper.get('[data-testid="seller-finance-to-initiate"]').text()).toContain("3")
    expect(wrapper.find('[data-testid="seller-payout-reconcile-withdrawal-1"]').exists()).toBe(true)
    expect(wrapper.text()).toContain("seller_payout_local")

    await wrapper.get('[data-testid="seller-payout-reconcile-withdrawal-1"]').trigger("click")
    await flushPromises()
    expect(reconciled).toEqual(["withdrawal-1"])

    await wrapper.get('[data-testid="seller-manual-payment-open"]').trigger("click")
    await flushPromises()
    const manualForm = document.querySelector<HTMLElement>('[data-testid="seller-manual-payment-form"]')!
    const shopSelect = manualForm.querySelector<HTMLSelectElement>("select")!
    await vi.waitFor(() => expect(shopSelect.querySelector('option[value="shop-1"]')).not.toBeNull())
    shopSelect.value = "shop-1"
    shopSelect.dispatchEvent(new Event("change", { bubbles: true }))
    const amountInput = manualForm.querySelector<HTMLInputElement>('input[type="number"]')!
    amountInput.value = "13000"
    amountInput.dispatchEvent(new Event("input", { bubbles: true }))
    await flushPromises()
    expect(manualForm.querySelector('[role="alert"]')).not.toBeNull()
    expect(manualForm.querySelector<HTMLButtonElement>('button[type="submit"]')?.disabled).toBe(true)

    wrapper.unmount()
  })
})
