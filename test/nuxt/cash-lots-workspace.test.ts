import { mountSuspended, registerEndpoint } from "@nuxt/test-utils/runtime"
import { flushPromises } from "@vue/test-utils"
import { readBody } from "h3"
import { afterEach, describe, expect, it, vi } from "vitest"
import CashLotsWorkspace from "@/components/operations/CashLotsWorkspace.vue"

const caisse = {
  id: "caisse-1",
  porteurId: "membre-1",
  porteurNom: "Awa",
  journee: "2026-12-23T00:00:00.000Z",
  statut: "validee" as const,
  lotCaisseId: null,
  montantAttendu: 10_000,
  montantDeclare: 10_000,
  montantCompte: 10_000,
  ecart: 0,
  compteePar: "membre-2",
  compteeLe: "2026-12-23T19:00:00.000Z",
  valideePar: "membre-3",
  valideeLe: "2026-12-23T20:00:00.000Z",
  note: null,
  creeLe: "2026-12-23T08:00:00.000Z",
  ecarts: [],
  _count: { encaissements: 2 },
}

const sealedLot = {
  id: "lot-1",
  reference: "LC-20261224-ABC12345",
  numeroScelle: "SC-001",
  statut: "scelle" as const,
  montantAttendu: 10_000,
  montantCompte: 10_000,
  montantDepose: null,
  ecartDepot: null,
  referenceDepot: null,
  motifEcart: null,
  creePar: "membre-1",
  creeParNom: "Awa",
  deposePar: null,
  deposeParNom: null,
  arbitrePar: null,
  arbitreParNom: null,
  scelleLe: "2026-12-24T08:00:00.000Z",
  deposeLe: null,
  clotureLe: null,
  creeLe: "2026-12-24T08:00:00.000Z",
}

function lotPage(elements: (typeof sealedLot)[] = []) {
  return {
    elements: elements.map(lot => ({ ...lot, nombreCaisses: 1 })),
    pagination: { page: 1, parPage: 20, total: elements.length },
  }
}

describe("cash lots workspace", () => {
  afterEach(() => useNuxtApp().$queryClient.clear())

  it("seals selected caisses and records a bank deposit from the dashboard", async () => {
    let created = false
    let createBody: unknown
    let depositBody: unknown
    let lotListCalls = 0
    const lotsCleanup = registerEndpoint("/api/v1/caisses/lots", {
      method: "GET",
      handler: () => {
        lotListCalls += 1
        return lotPage(created ? [sealedLot] : [])
      },
    })
    const caisseCleanup = registerEndpoint("/api/v1/caisses", {
      method: "GET",
      handler: () => ({
        elements: created ? [] : [caisse],
        pagination: { page: 1, parPage: 50, total: created ? 0 : 1 },
      }),
    })
    const detailCleanup = registerEndpoint("/api/v1/caisses/lots/lot-1", {
      method: "GET",
      handler: () => ({ ...sealedLot, remises: [caisse] }),
    })
    const createCleanup = registerEndpoint("/api/v1/caisses/lots", {
      method: "POST",
      handler: async event => {
        createBody = await readBody(event)
        created = true
        return { id: "lot-1" }
      },
    })
    const depositCleanup = registerEndpoint("/api/v1/caisses/lots/lot-1/depot", {
      method: "POST",
      handler: async event => {
        depositBody = await readBody(event)
        return { id: "lot-1" }
      },
    })
    useNuxtApp().$queryClient.setQueryData(["v1", "moi"], {
      userId: "u1",
      membreId: "membre-1",
      nom: "Awa",
      courriel: "awa@example.com",
      roles: ["direction"],
    })

    const wrapper = await mountSuspended(CashLotsWorkspace)
    await flushPromises()
    await wrapper.get("[data-testid='cash-lot-candidate-caisse-1']").setValue(true)
    await wrapper.get("[data-testid='cash-lot-seal-number']").setValue("SC-001")
    expect(wrapper.get("[data-testid='cash-lot-create-submit']").attributes("disabled")).toBeUndefined()
    await wrapper.get("[data-testid='cash-lot-create'] form").trigger("submit")
    await flushPromises()

    expect(createBody).toEqual({ caisseIds: ["caisse-1"], numeroScelle: "SC-001" })
    await vi.waitFor(() => expect(lotListCalls).toBeGreaterThan(1))
    await vi.waitFor(() => expect(wrapper.find("[data-testid='cash-lot-row-lot-1']").exists()).toBe(true))

    await vi.waitFor(() => expect(wrapper.find("[data-testid='cash-lot-deposit-reference']").exists()).toBe(true))
    await wrapper.get("[data-testid='cash-lot-deposit-reference']").setValue("DEP-001")
    await wrapper.get("[data-testid='cash-lot-detail'] form").trigger("submit")
    await flushPromises()
    await vi.waitFor(() =>
      expect(depositBody).toEqual({
        montantDepose: 10_000,
        referenceDepot: "DEP-001",
      }),
    )

    lotsCleanup()
    caisseCleanup()
    detailCleanup()
    createCleanup()
    depositCleanup()
    wrapper.unmount()
  })
})
