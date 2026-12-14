import { mountSuspended, registerEndpoint } from "@nuxt/test-utils/runtime"
import { getQuery, readBody } from "h3"
import { afterEach, describe, expect, it, vi } from "vitest"
import GatewayRefund from "@/components/operations/installment/GatewayRefund.vue"
import PaymentGatewayWorkspace from "@/components/operations/PaymentGatewayWorkspace.vue"
import MobileMoneyRequest from "@/components/orders/MobileMoneyRequest.vue"

let cleanups: Array<() => void> = []
afterEach(() => {
  cleanups.forEach(cleanup => cleanup())
  cleanups = []
  useNuxtApp().$queryClient.clear()
})

describe("payment gateway (direction)", () => {
  it("shows each configured provider and its attempts, and lets direction change the active default", async () => {
    const integratorUpdates: unknown[] = []
    cleanups = [
      registerEndpoint("/api/v1/paiements/integrateurs", {
        method: "GET",
        handler: () => ({
          fournisseurParDefaut: "keypay",
          fournisseurs: {
            keypay: { actif: true, pret: true, certification: { erreurs: [], environnement: "production" } },
            kratospay: {
              actif: true,
              pret: false,
              certification: { erreurs: ["identifiants absents"], environnement: "production" },
            },
          },
        }),
      }),
      registerEndpoint("/api/v1/paiements/integrateurs", {
        method: "PUT",
        handler: async event => {
          integratorUpdates.push(await readBody(event))
          return {
            fournisseurParDefaut: "kratospay",
            fournisseurs: {
              keypay: { actif: true, pret: true, certification: { erreurs: [], environnement: "production" } },
              kratospay: {
                actif: true,
                pret: false,
                certification: { erreurs: ["identifiants absents"], environnement: "production" },
              },
            },
          }
        },
      }),
      registerEndpoint("/api/v1/paiements/transactions", {
        method: "GET",
        handler: () => ({
          compteurs: { attente: 1, echec: 0, reussis: 0 },
          elements: [
            {
              transId: "KM-KEYPAY",
              fournisseur: "keypay",
              statut: "PENDING",
              montant: 15000,
              operateur: "orange",
              telephone: "690112233",
              demandeLe: "2026-12-11T00:00:00.000Z",
              derniereVerificationLe: null,
              prochaineVerificationLe: null,
              tentativesVerification: 0,
              objet: { type: "commande", reference: "CM-KEYPAY" },
            },
          ],
        }),
      }),
      registerEndpoint("/api/v1/paiements/operateurs", {
        method: "GET",
        handler: () => ({ operateurs: { orange: true, mtn: true } }),
      }),
    ]
    useNuxtApp().$queryClient.setQueryData(["v1", "moi"], { roles: ["direction"] })
    const wrapper = await mountSuspended(PaymentGatewayWorkspace)

    await vi.waitFor(() => expect(wrapper.find("[data-testid='gateway-attempt-KM-KEYPAY']").exists()).toBe(true))
    expect(wrapper.find("[data-testid='gateway-integrator-keypay']").exists()).toBe(true)
    expect(wrapper.find("[data-testid='gateway-integrator-kratospay']").exists()).toBe(true)
    expect(wrapper.get("[data-testid='gateway-attempt-KM-KEYPAY']").text()).toContain("KeyPay (production)")

    await wrapper.get("[data-testid='gateway-integrator-default']").setValue("kratospay")
    await vi.waitFor(() =>
      expect(integratorUpdates).toEqual([
        expect.objectContaining({
          fournisseurParDefaut: "kratospay",
          fournisseurs: expect.objectContaining({
            keypay: expect.objectContaining({ actif: true }),
            kratospay: expect.objectContaining({ actif: true }),
          }),
        }),
      ]),
    )
  })

  it("shows the configuration, the waiting attempts, and checks one with Kratospay", async () => {
    const queries: Array<Record<string, unknown>> = []
    const checked: string[] = []
    const operatorUpdates: unknown[] = []
    cleanups = [
      registerEndpoint("/api/v1/paiements/kratospay/certification", {
        method: "GET",
        handler: () => ({
          pret: false,
          base: "https://api.kratospay.com",
          environnement: "production",
          notificationsSignees: true,
          consultationStatut: false,
          erreurs: ["consultation du statut non configurée"],
        }),
      }),
      registerEndpoint("/api/v1/paiements/integrateurs", {
        method: "GET",
        handler: () => ({
          fournisseurParDefaut: "keypay",
          fournisseurs: {
            keypay: { actif: true, pret: true, certification: { erreurs: [], environnement: "production" } },
            kratospay: {
              actif: true,
              pret: false,
              certification: { erreurs: ["consultation du statut non configurée"], environnement: "production" },
            },
          },
        }),
      }),
      registerEndpoint("/api/v1/paiements/transactions", {
        method: "GET",
        handler: event => {
          queries.push(getQuery(event))
          return {
            compteurs: { attente: 1, echec: 1, reussis: 4 },
            elements: [
              {
                transId: "KM1",
                fournisseur: "kratospay",
                statut: "PENDING",
                montant: 45000,
                operateur: "orange",
                telephone: "690112233",
                demandeLe: "2026-10-28T10:00:00.000Z",
                derniereVerificationLe: "2026-10-28T10:02:00.000Z",
                prochaineVerificationLe: "2026-10-28T10:07:00.000Z",
                tentativesVerification: 3,
                objet: { type: "commande", reference: "CM-1" },
              },
              {
                transId: "KM2",
                fournisseur: "kratospay",
                statut: "UNRECOVERABLE",
                montant: 25000,
                operateur: "mtn",
                telephone: "670112233",
                demandeLe: "2026-10-27T09:00:00.000Z",
                derniereVerificationLe: "2026-10-28T09:01:00.000Z",
                prochaineVerificationLe: null,
                tentativesVerification: 24,
                objet: { type: "commande", reference: "CM-2" },
              },
            ],
          }
        },
      }),
      registerEndpoint("/api/v1/paiements/operateurs", {
        method: "GET",
        handler: () => ({ operateurs: { orange: true, mtn: false } }),
      }),
      registerEndpoint("/api/v1/paiements/operateurs/mtn", {
        method: "PUT",
        handler: async event => {
          operatorUpdates.push(await readBody(event))
          return { operateur: "mtn", actif: true }
        },
      }),
      registerEndpoint("/api/v1/paiements/transactions/KM1/consultation", {
        method: "POST",
        handler: () => {
          checked.push("KM1")
          return { encaisse: true, statut: "SUCCESS" }
        },
      }),
    ]
    useNuxtApp().$queryClient.setQueryData(["v1", "moi"], { roles: ["direction"] })
    const wrapper = await mountSuspended(PaymentGatewayWorkspace)
    await vi.waitFor(() => expect(wrapper.find("[data-testid='gateway-attempt-KM1']").exists()).toBe(true))
    expect(queries[0]).toMatchObject({ etat: "attente" })
    expect(wrapper.get("[data-testid='gateway-ready']").text()).toBe("Incomplete configuration")
    expect(wrapper.text()).toContain("consultation du statut non configurée")
    expect(wrapper.get("[data-testid='gateway-attempt-KM1']").text()).toContain("Order CM-1")
    expect(wrapper.get("[data-testid='gateway-attempt-KM1']").text()).toContain("KratosPay")
    expect(wrapper.get("[data-testid='gateway-attempt-KM1']").text()).toContain("3 checks")
    expect(wrapper.get("[data-testid='gateway-attempt-KM2']").text()).toContain("Unrecoverable")
    expect(wrapper.find("[data-testid='gateway-check-KM2']").exists()).toBe(false)
    await vi.waitFor(() => expect(wrapper.find("[data-testid='gateway-operator-mtn']").exists()).toBe(true))
    await wrapper.get("[data-testid='gateway-operator-mtn']").trigger("click")
    await vi.waitFor(() => expect(operatorUpdates).toEqual([{ operateur: "mtn", actif: true }]))

    await wrapper.get("[data-testid='gateway-check-KM1']").trigger("click")
    await vi.waitFor(() => expect(checked).toEqual(["KM1"]))

    await wrapper.get("[data-testid='gateway-state-echec']").trigger("click")
    await vi.waitFor(() => expect(queries.at(-1)).toMatchObject({ etat: "echec" }))
  })

  it("keeps operator switches hidden from the manager", async () => {
    cleanups = [
      registerEndpoint("/api/v1/paiements/kratospay/certification", {
        method: "GET",
        handler: () => ({
          pret: true,
          base: null,
          environnement: null,
          notificationsSignees: true,
          consultationStatut: true,
          erreurs: [],
        }),
      }),
      registerEndpoint("/api/v1/paiements/kratospay/transactions", {
        method: "GET",
        handler: () => ({ compteurs: { attente: 0, echec: 0, reussis: 0 }, elements: [] }),
      }),
      registerEndpoint("/api/v1/paiements/operateurs", {
        method: "GET",
        handler: () => ({ operateurs: { orange: true, mtn: true } }),
      }),
    ]
    useNuxtApp().$queryClient.setQueryData(["v1", "moi"], { roles: ["gestionnaire"] })
    const wrapper = await mountSuspended(PaymentGatewayWorkspace)
    await vi.waitFor(() => expect(wrapper.text()).toContain("Orange Money"))
    expect(wrapper.find("[data-testid='gateway-operator-orange']").exists()).toBe(false)
    expect(wrapper.find("[data-testid='gateway-operator-mtn']").exists()).toBe(false)
  })
})

describe("installment refund through Kratospay", () => {
  const plan = (remboursementPasserelle: unknown) =>
    ({
      reference: "PE-ABC123",
      statut: "annule_defaillance",
      rembourse: false,
      montantVerseFcfa: 30000,
      remboursementPasserelle,
    }) as never

  it("sends the refund, then offers to check it once submitted", async () => {
    const calls: string[] = []
    cleanups = [
      registerEndpoint("/api/v1/marketplace/echelonnement/admin/plans/PE-ABC123/remboursement/passerelle", {
        method: "POST",
        handler: () => {
          calls.push("passerelle")
          return {}
        },
      }),
    ]
    const nouveau = await mountSuspended(GatewayRefund, { props: { plan: plan(null) } })
    await nouveau.get("[data-testid='installment-plan-gateway-refund-PE-ABC123']").trigger("click")
    await vi.waitFor(() => expect(calls).toEqual(["passerelle"]))

    const soumis = await mountSuspended(GatewayRefund, {
      props: { plan: plan({ statut: "soumis", telephone: "690112233", montantFcfa: 30000, raisonEchec: null }) },
    })
    expect(soumis.get("[data-testid='installment-plan-gateway-PE-ABC123']").text()).toContain("690112233")
    expect(soumis.find("[data-testid='installment-plan-gateway-refund-PE-ABC123']").exists()).toBe(false)
    expect(soumis.find("[data-testid='installment-plan-gateway-check-PE-ABC123']").exists()).toBe(true)
  })
})

describe("mobile money request on an order", () => {
  it("sends the prompt for the order with the delivery number and the chosen operator", async () => {
    const bodies: unknown[] = []
    cleanups = [
      registerEndpoint("/api/v1/paiements/direct", {
        method: "POST",
        handler: async event => {
          bodies.push(await readBody(event))
          return {
            transId: "KM2",
            montant: 20000,
            telephone: "677000000",
            statut: "en_attente",
            instruction: "Composez votre code pour valider.",
          }
        },
      }),
    ]
    const wrapper = await mountSuspended(MobileMoneyRequest, {
      props: {
        order: {
          reference: "CM-NT1",
          telephoneLivraison: "677000000",
          totalEstimeTtc: 25000,
          totalFermeTtc: 25000,
          resteAPayer: 20000,
          paiement: { duMaintenant: 20000 },
        } as never,
      },
    })
    expect(wrapper.get("[data-testid='orders-detail-mobile-money']").text().replace(/\D/g, "")).toContain("25000")
    expect(wrapper.get("[data-testid='orders-detail-mobile-money-amount']").text().replace(/\D/g, "")).toContain(
      "20000",
    )
    expect((wrapper.get("[data-testid='orders-detail-mobile-money-phone']").element as HTMLInputElement).value).toBe(
      "677000000",
    )
    await wrapper.get("select").setValue("mtn")
    await wrapper.get("form").trigger("submit")
    await vi.waitFor(() => expect(bodies).toEqual([{ reference: "CM-NT1", telephone: "677000000", operateur: "mtn" }]))
    expect(wrapper.get("[data-testid='orders-detail-mobile-money-result']").text()).toContain("Composez votre code")
  })
})
