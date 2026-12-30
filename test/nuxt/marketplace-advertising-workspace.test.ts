import { mountSuspended, registerEndpoint } from "@nuxt/test-utils/runtime"
import { flushPromises } from "@vue/test-utils"
import { readBody } from "h3"
import { afterEach, describe, expect, it, vi } from "vitest"
import MarketplaceAdvertisingWorkspace from "@/components/operations/MarketplaceAdvertisingWorkspace/MarketplaceAdvertisingWorkspace.vue"

const settings = {
  actif: true,
  standardActif: true,
  premiumActif: true,
  prixParOffreJourFcfa: 1000,
  prixPremiumParOffreJourFcfa: 2500,
  minimumOffres: 1,
  maximumOffres: 10,
  maximumAfficheesAccueil: 12,
}

let cleanups: Array<() => void> = []
afterEach(() => {
  cleanups.forEach(cleanup => cleanup())
  cleanups = []
  document.body.innerHTML = ""
  useNuxtApp().$queryClient.clear()
})

describe("marketplace advertising packs", () => {
  it("lets Direction configure Standard and Premium independently", async () => {
    let saved: typeof settings | undefined
    cleanups = [
      registerEndpoint("/api/v1/marketplace/publicites/administration", {
        method: "GET",
        handler: () => ({
          reglages: {
            ...(saved ?? settings),
            id: 1,
            modifiePar: null,
            creeLe: "2026-12-01T00:00:00Z",
            modifieLe: "2026-12-30T00:00:00Z",
          },
          indicateurs: { actives: 0, programmees: 0, attentePaiement: 0, revenuFcfa: 0 },
          campagnes: [
            {
              id: "campaign-premium",
              pack: "premium",
              statut: "annulee",
              statutAffiche: "annulee",
              dateDebut: "2026-12-05T00:00:00.000Z",
              dateFin: "2026-12-07T23:59:59.999Z",
              nombreJours: 3,
              totalFcfa: 7500,
              motifSuspension: null,
              boutique: { nom: "Boutique test", slug: "boutique-test" },
              offres: [{ offre: { id: "offer-1", titre: null, produit: { nom: "Produit test" } } }],
              remboursement: null,
            },
          ],
        }),
      }),
      registerEndpoint("/api/v1/marketplace/publicites/administration/reglages", {
        method: "PUT",
        handler: async event => {
          saved = await readBody(event)
          return saved
        },
      }),
    ]
    useNuxtApp().$queryClient.setQueryData(["v1", "moi"], { type: "equipe", membreId: "m1", roles: ["direction"] })

    const wrapper = await mountSuspended(MarketplaceAdvertisingWorkspace, { attachTo: document.body })
    await flushPromises()
    expect(wrapper.text()).toContain("Standard Pack")
    expect(wrapper.text()).toContain("Premium Pack")
    expect(wrapper.text()).toContain("Promotion on KatiMarket and on social networks managed by the KatiMarket team.")

    await wrapper.get("[data-testid='advertising-standard-price']").setValue("1250")
    await wrapper.get("[data-testid='advertising-premium-price']").setValue("3200")
    await wrapper.get("[data-testid='advertising-standard-enabled']").setValue(false)
    await wrapper.get("[data-testid='advertising-save']").trigger("click")
    await vi.waitFor(() => expect(saved).toBeTruthy())
    expect(saved).toEqual({
      ...settings,
      standardActif: false,
      premiumActif: true,
      prixParOffreJourFcfa: 1250,
      prixPremiumParOffreJourFcfa: 3200,
    })
    wrapper.unmount()
    useNuxtApp().$queryClient.removeQueries({ queryKey: ["v1", "marketplace", "publicites"] })
    const reopened = await mountSuspended(MarketplaceAdvertisingWorkspace)
    await vi.waitFor(() => {
      expect(reopened.get<HTMLInputElement>("[data-testid='advertising-standard-price']").element.value).toBe("1250")
      expect(reopened.get<HTMLInputElement>("[data-testid='advertising-premium-price']").element.value).toBe("3200")
    })
    reopened.unmount()
  })
})
