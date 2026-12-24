import { mountSuspended, registerEndpoint } from "@nuxt/test-utils/runtime"
import { flushPromises } from "@vue/test-utils"
import { readBody } from "h3"
import { afterEach, describe, expect, it, vi } from "vitest"
import DeliveryFeesWorkspace from "@/components/operations/DeliveryFeesWorkspace.vue"

const GRID = [
  {
    id: "f1",
    quartierId: "q-akwa",
    quartier: "Akwa",
    ville: "Douala",
    mode: "katihub",
    montantFcfa: 2000,
    classification: "leger",
    natureTarif: "fixe",
    pourcentageBps: 0,
    gratuitDesFcfa: 100000,
    actif: true,
    creeLe: "2026-10-15T08:00:00.000Z",
    modifieLe: "2026-10-15T08:00:00.000Z",
  },
  {
    id: "f2",
    quartierId: "q-bastos",
    quartier: "Bastos",
    ville: "Yaoundé",
    mode: "vendeur",
    montantFcfa: 1500,
    classification: "leger",
    natureTarif: "fixe",
    pourcentageBps: 0,
    gratuitDesFcfa: null,
    actif: false,
    creeLe: "2026-10-15T08:00:00.000Z",
    modifieLe: "2026-10-15T08:00:00.000Z",
  },
]
const LOCALITIES = [
  {
    id: "c-douala",
    nom: "Douala",
    active: true,
    ordre: 0,
    quartiers: [{ id: "q-akwa", nom: "Akwa", actif: true, ordre: 0 }],
  },
  {
    id: "c-yaounde",
    nom: "YaoundÃ©",
    active: true,
    ordre: 1,
    quartiers: [{ id: "q-bastos", nom: "Bastos", actif: true, ordre: 0 }],
  },
]

type Command = { method: string; path: string; body?: unknown }
let cleanups: Array<() => void> = []
afterEach(() => {
  cleanups.forEach(cleanup => cleanup())
  cleanups = []
  document.body.innerHTML = ""
  useNuxtApp().$queryClient.clear()
})

function api(commands: Command[], grid = GRID) {
  const record = (method: string, path: string) => async (event: Parameters<typeof readBody>[0]) => {
    commands.push({ method, path, ...(method === "DELETE" ? {} : { body: await readBody(event) }) })
    return { ok: true }
  }
  cleanups = [
    registerEndpoint("/api/v1/marketplace/livraison/tarifs/administration", { method: "GET", handler: () => grid }),
    registerEndpoint("/api/v1/marketplace/localites/administration", { method: "GET", handler: () => LOCALITIES }),
    registerEndpoint("/api/v1/marketplace/livraison/tarifs", { method: "POST", handler: record("POST", "/") }),
    registerEndpoint("/api/v1/marketplace/livraison/tarifs/f1", { method: "PATCH", handler: record("PATCH", "f1") }),
    registerEndpoint("/api/v1/marketplace/livraison/tarifs/f2", { method: "PATCH", handler: record("PATCH", "f2") }),
  ]
}

const byTestId = (id: string) => document.querySelector<HTMLElement>(`[data-testid='${id}']`)
async function setInput(id: string, value: string) {
  const input = byTestId(id) as HTMLInputElement | HTMLSelectElement
  input.value = value
  input.dispatchEvent(new Event(input instanceof HTMLSelectElement ? "change" : "input"))
  await flushPromises()
}

describe("delivery fees workspace", () => {
  it("shows neighborhood tariff groups instead of city-only groups", async () => {
    api(
      [],
      [
        {
          id: "q1-k",
          quartierId: "quartier-akwa",
          quartier: "Akwa",
          ville: "Douala",
          mode: "katihub",
          montantFcfa: 1200,
          classification: "leger",
          natureTarif: "fixe",
          pourcentageBps: 0,
          gratuitDesFcfa: null,
          actif: true,
          creeLe: "2026-10-01T08:00:00.000Z",
          modifieLe: "2026-10-01T08:00:00.000Z",
        },
        {
          id: "q1-v",
          quartierId: "quartier-akwa",
          quartier: "Akwa",
          ville: "Douala",
          mode: "vendeur",
          montantFcfa: 800,
          classification: "leger",
          natureTarif: "fixe",
          pourcentageBps: 0,
          gratuitDesFcfa: 25000,
          actif: true,
          creeLe: "2026-10-01T08:00:00.000Z",
          modifieLe: "2026-10-01T08:00:00.000Z",
        },
      ],
    )
    const wrapper = await mountSuspended(DeliveryFeesWorkspace, { attachTo: document.body })
    await flushPromises()

    expect(wrapper.text()).toContain("Douala")
    expect(wrapper.text()).toContain("Akwa")
    wrapper.unmount()
  })

  it("offers only the two domicile modes in the tariff form", async () => {
    api([])
    const wrapper = await mountSuspended(DeliveryFeesWorkspace, { attachTo: document.body })
    await wrapper.get("[data-testid='delivery-fee-create']").trigger("click")
    await flushPromises()
    const mode = byTestId("delivery-fee-mode") as HTMLSelectElement
    expect(Array.from(mode.options).map(option => option.value)).toEqual(["katihub", "vendeur"])
    wrapper.unmount()
  })

  it("groups fees under neighbourhoods with each mode's fee, threshold and state", async () => {
    api([])
    const wrapper = await mountSuspended(DeliveryFeesWorkspace, { attachTo: document.body })
    await flushPromises()

    const akwa = wrapper.get("[data-testid='delivery-district-Akwa']").text()
    expect(akwa).toContain("Kati Express")
    expect(akwa).toMatch(/2,000/)
    expect(akwa).toContain("free from")
    expect(wrapper.get("[data-testid='delivery-fee-f2']").text()).toContain("Inactive")
    wrapper.unmount()
  })

  it("shows all four product classifications and opens the selected missing tariff", async () => {
    api([])
    const wrapper = await mountSuspended(DeliveryFeesWorkspace, { attachTo: document.body })
    await flushPromises()

    const district = wrapper.get("[data-testid='delivery-district-Akwa']")
    expect(district.get("[data-testid='delivery-fee-slot-q-akwa-katihub-leger']").text()).toContain("2,000")
    expect(district.get("[data-testid='delivery-fee-slot-q-akwa-katihub-lourd']").text()).toContain("Not configured")
    expect(district.get("[data-testid='delivery-fee-slot-q-akwa-vendeur-volumineux']").text()).toContain(
      "Not configured",
    )
    expect(district.get("[data-testid='delivery-fee-slot-q-akwa-katihub-sensible']").text()).toContain("Not configured")

    await district.get("[data-testid='delivery-fee-slot-q-akwa-katihub-sensible'] button").trigger("click")
    await flushPromises()
    expect((byTestId("delivery-fee-mode") as HTMLSelectElement).value).toBe("katihub")
    expect((byTestId("delivery-fee-classification") as HTMLSelectElement).value).toBe("sensible")
    expect((byTestId("delivery-fee-district") as HTMLSelectElement).value).toBe("q-akwa")
    wrapper.unmount()
  })

  it("creates a percentage tariff for heavy products", async () => {
    const commands: Command[] = []
    api(commands)
    const wrapper = await mountSuspended(DeliveryFeesWorkspace, { attachTo: document.body })
    await flushPromises()

    await wrapper.get("[data-testid='delivery-fee-create']").trigger("click")
    await flushPromises()
    await setInput("delivery-fee-district", "q-akwa")
    await setInput("delivery-fee-mode", "katihub")
    await setInput("delivery-fee-classification", "lourd")
    await setInput("delivery-fee-nature", "pourcentage")
    await setInput("delivery-fee-percentage", "5")
    byTestId("delivery-fee-form")!
      .querySelector("form")!
      .dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }))
    await vi.waitFor(() => expect(commands).toHaveLength(1))

    expect(commands[0]).toEqual({
      method: "POST",
      path: "/",
      body: {
        quartierId: "q-akwa",
        mode: "katihub",
        montantFcfa: 0,
        classification: "lourd",
        natureTarif: "pourcentage",
        pourcentageBps: 500,
      },
    })
    wrapper.unmount()
  })

  it("creates a tariff, edits a fee and removes a threshold, and reactivates a tariff", async () => {
    const commands: Command[] = []
    api(commands)
    const wrapper = await mountSuspended(DeliveryFeesWorkspace, { attachTo: document.body })
    await flushPromises()

    await wrapper.get("[data-testid='delivery-fee-create']").trigger("click")
    await flushPromises()
    await setInput("delivery-fee-district", "q-akwa")
    await setInput("delivery-fee-mode", "katihub")
    await setInput("delivery-fee-amount", "2500")
    byTestId("delivery-fee-submit")!.click()
    await vi.waitFor(() => expect(commands).toHaveLength(1))

    const editButton = () =>
      wrapper
        .get("[data-testid='delivery-fee-f1']")
        .findAll("button")
        .find(button => button.text() === "Edit")!
    await vi.waitFor(() => expect(editButton().attributes("disabled")).toBeUndefined())
    await editButton().trigger("click")
    await flushPromises()
    await setInput("delivery-fee-amount", "2500")
    await setInput("delivery-fee-threshold", "")
    byTestId("delivery-fee-submit")!.click()
    await vi.waitFor(() => expect(commands).toHaveLength(2))

    const activate = () =>
      wrapper
        .get("[data-testid='delivery-fee-f2']")
        .findAll("button")
        .find(button => button.text() === "Activate")!
    await vi.waitFor(() => expect(activate().attributes("disabled")).toBeUndefined())
    await activate().trigger("click")
    await vi.waitFor(() => expect(commands).toHaveLength(3))

    expect(commands).toEqual([
      {
        method: "POST",
        path: "/",
        body: {
          quartierId: "q-akwa",
          mode: "katihub",
          montantFcfa: 2500,
          classification: "leger",
          natureTarif: "fixe",
        },
      },
      {
        method: "PATCH",
        path: "f1",
        body: {
          montantFcfa: 2500,
          classification: "leger",
          natureTarif: "fixe",
          gratuitDesFcfa: null,
        },
      },
      { method: "PATCH", path: "f2", body: { actif: true } },
    ])
    wrapper.unmount()
  })
})
