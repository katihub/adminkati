import { mountSuspended, registerEndpoint } from "@nuxt/test-utils/runtime"
import { flushPromises } from "@vue/test-utils"
import { readBody } from "h3"
import { afterEach, describe, expect, it, vi } from "vitest"
import AgencyRouteFeesWorkspace from "@/components/operations/AgencyRouteFeesWorkspace.vue"

const LOCALITIES = [
  { id: "douala", nom: "Douala", active: true, ordre: 0, quartiers: [] },
  { id: "kribi", nom: "Kribi", active: true, ordre: 1, quartiers: [] },
  { id: "maroua", nom: "Maroua", active: true, ordre: 2, quartiers: [] },
]
const ROUTES = [
  {
    id: "route-douala-kribi",
    villeDepartId: "douala",
    villeDepart: "Douala",
    villeArriveeId: "kribi",
    villeArrivee: "Kribi",
    classification: "leger",
    tauxBps: 500,
    minimumFcfa: 0,
    actif: true,
    creeLe: "2026-11-27T08:00:00.000Z",
    modifieLe: "2026-11-27T08:00:00.000Z",
  },
]

let cleanups: Array<() => void> = []
afterEach(() => {
  cleanups.forEach(cleanup => cleanup())
  cleanups = []
  document.body.innerHTML = ""
  useNuxtApp().$queryClient.clear()
})

function api(created: unknown[]) {
  cleanups = [
    registerEndpoint("/api/v1/marketplace/livraison/tarifs-agence/administration", {
      method: "GET",
      handler: () => ROUTES,
    }),
    registerEndpoint("/api/v1/marketplace/localites/administration", {
      method: "GET",
      handler: () => LOCALITIES,
    }),
    registerEndpoint("/api/v1/marketplace/livraison/tarifs-agence", {
      method: "POST",
      handler: async event => {
        created.push(await readBody(event))
        return { id: "route-maroua-kribi" }
      },
    }),
  ]
}

async function select(id: string, value: string) {
  const control = document.querySelector<HTMLSelectElement>(`[data-testid='${id}']`)!
  control.value = value
  control.dispatchEvent(new Event("change"))
  await flushPromises()
}

describe("agency route fees workspace", () => {
  it("shows the directed route and its percentage", async () => {
    api([])
    const wrapper = await mountSuspended(AgencyRouteFeesWorkspace, { attachTo: document.body })
    await flushPromises()

    const route = wrapper.get("[data-testid='agency-route-route-douala-kribi']").text()
    expect(route).toContain("Douala")
    expect(route).toContain("Kribi")
    expect(route).toContain("5")
    expect(route).toContain("Light")
    wrapper.unmount()
  })

  it("creates a directed route in basis points and rejects an identical departure and arrival", async () => {
    const created: unknown[] = []
    api(created)
    const wrapper = await mountSuspended(AgencyRouteFeesWorkspace, { attachTo: document.body })
    await flushPromises()

    await wrapper.get("[data-testid='agency-route-create']").trigger("click")
    await select("agency-route-departure", "maroua")
    await select("agency-route-arrival", "maroua")
    const submit = document.querySelector<HTMLButtonElement>("[data-testid='agency-route-submit']")!
    expect(submit.disabled).toBe(true)

    await select("agency-route-arrival", "kribi")
    await select("agency-route-classification", "sensible")
    const rate = document.querySelector<HTMLInputElement>("[data-testid='agency-route-rate']")!
    rate.value = "10"
    rate.dispatchEvent(new Event("input"))
    await flushPromises()
    submit.dispatchEvent(new MouseEvent("click"))

    await vi.waitFor(() =>
      expect(created).toEqual([
        {
          villeDepartId: "maroua",
          villeArriveeId: "kribi",
          classification: "sensible",
          tauxBps: 1000,
          minimumFcfa: 0,
        },
      ]),
    )
    wrapper.unmount()
  })
})
