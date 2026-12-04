import { mountSuspended, registerEndpoint } from "@nuxt/test-utils/runtime"
import { flushPromises } from "@vue/test-utils"
import { afterEach, describe, expect, it, vi } from "vitest"
import ShopMembers from "@/components/operations/ShopMembers/ShopMembers.vue"

const SHOP = "11111111-1111-4111-8111-111111111111"
const SELLER = "22222222-2222-4222-8222-222222222222"

const owner = {
  id: "m1",
  courriel: "awa@nowtech.cm",
  nom: "Awa Ngono",
  telephone: "+237 699 12 34 56",
  roles: ["proprietaire"],
  actif: true,
}
const manager = {
  id: "m2",
  courriel: "paul@nowtech.cm",
  nom: "Paul Eto",
  telephone: null,
  roles: ["gestionnaire"],
  actif: false,
}

describe("shop members in the seller record", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  it("lets the team call or e-mail each member, and says when no phone was given", async () => {
    const wrapper = await mountSuspended(ShopMembers, {
      props: { members: [owner, manager], sellerId: SELLER, shopId: SHOP, canDelete: false },
    })
    const phones = wrapper.findAll("[data-testid='shop-member-phone']")
    expect(phones).toHaveLength(1)
    expect(phones[0]!.attributes("href")).toBe("tel:+237699123456")
    expect(phones[0]!.text()).toBe("+237 699 12 34 56")
    expect(wrapper.find("a[href='mailto:awa@nowtech.cm']").exists()).toBe(true)
    expect(wrapper.text()).toContain("No phone given")
  })

  it("lets only the direction permanently delete a non-owner member after confirmation", async () => {
    let calls = 0
    const cleanup = registerEndpoint(`/api/v1/vendeurs/boutiques/${SHOP}/membres/${manager.id}`, {
      method: "DELETE",
      handler: () => {
        calls += 1
        return {
          id: manager.id,
          rattachementSupprime: true,
          identiteSupprimee: false,
          raisonConservation: "compte_client",
        }
      },
    })
    const wrapper = await mountSuspended(ShopMembers, {
      attachTo: document.body,
      props: { members: [owner, manager], sellerId: SELLER, shopId: SHOP, canDelete: true },
    })

    expect(wrapper.find(`[data-testid='shop-member-delete-${owner.id}']`).exists()).toBe(false)
    await wrapper.get(`[data-testid='shop-member-delete-${manager.id}']`).trigger("click")
    await flushPromises()
    expect(document.body.querySelector("[data-testid='shop-member-delete-confirm']")).not.toBeNull()
    await (wrapper.vm as unknown as { confirmDelete: () => Promise<void> }).confirmDelete()
    await vi.waitFor(() => expect(calls).toBe(1))
    cleanup()
  })
})
