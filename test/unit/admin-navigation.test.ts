import type { PublicSession, Role } from "../../app/types/session"
import { describe, expect, it } from "vitest"
import { operationsDomainByTab } from "../../app/utils/admin-destinations"
import {
  adminNavigationItems,
  isAdminNavigationItemActive,
  visibleAdminNavigationItems,
} from "../../app/utils/admin-navigation"

function sessionWith(...roles: Role[]): PublicSession {
  return {
    userId: "u1",
    membreId: "m1",
    nom: "Admin",
    courriel: "admin@example.com",
    roles,
  }
}

function idsFor(session: PublicSession | null) {
  return visibleAdminNavigationItems(session).map(item => item.id)
}

function operationTabsFor(session: PublicSession) {
  return visibleAdminNavigationItems(session)
    .flatMap(item => item.children ?? [])
    .flatMap(item => (typeof item.query?.tab === "string" ? [item.query.tab] : []))
    .sort()
}

describe("admin navigation visibility", () => {
  it("keeps the administration settings entry exclusive to direction", () => {
    const administration = (roles: Role[]) =>
      visibleAdminNavigationItems(sessionWith(...roles)).find(item => item.id === "administration")?.children ?? []
    expect(administration(["direction"]).find(item => item.id === "settings")?.to).toBe("/settings")
    for (const role of ["comptoir", "preparation", "livreur", "point_focal"] as const) {
      expect(administration([role]).some(item => item.id === "settings")).toBe(false)
    }
    expect(
      visibleAdminNavigationItems(null)
        .find(item => item.id === "administration")
        ?.children?.some(item => item.id === "settings"),
    ).toBe(false)
  })
  it("opens the seller domain on an authorized module for a counter", () => {
    const sellers = visibleAdminNavigationItems(sessionWith("comptoir")).find(item => item.id === "sellers")
    expect(sellers?.children?.map(item => item.id)).toEqual(["seller-trust"])
    expect(sellers?.to).toBe("/operations?tab=seller-trust")
  })
  it("shows a counter every operations module enabled for their role", () => {
    expect(operationTabsFor(sessionWith("comptoir"))).toEqual([
      "cash-registers",
      "customer-requests",
      "kati-review",
      "marketplace-catalogue",
      "marketplace-disputes",
      "seller-trust",
    ])
  })
  it("gives direction every business domain destination", () => {
    expect(idsFor(sessionWith("direction"))).toEqual([
      "pilotage",
      "commerce",
      "catalogue",
      "sellers",
      "clients",
      "logistics",
      "finance",
      "marketing",
      "administration",
    ])
  })

  it("shows a counter finance access but withholds direction-only logistics destinations", () => {
    expect(idsFor(sessionWith("comptoir"))).toEqual([
      "pilotage",
      "commerce",
      "catalogue",
      "sellers",
      "clients",
      "finance",
      "marketing",
      "administration",
    ])
  })

  it("gives preparation only pilotage, commerce, and the shared team directory", () => {
    expect(idsFor(sessionWith("preparation"))).toEqual(["pilotage", "commerce", "administration"])
  })

  it("gives a courier only pilotage, commerce, and the shared team directory", () => {
    expect(idsFor(sessionWith("livreur"))).toEqual(["pilotage", "commerce", "administration"])
  })

  it("withholds every role-gated destination from a session that has not loaded", () => {
    expect(idsFor(null)).toEqual(["administration"])
  })

  it("gives a KATI focal point only the operational domains and modules they can access", () => {
    const session = sessionWith("point_focal")
    expect(idsFor(session)).toEqual([
      "focal",
      "commerce",
      "catalogue",
      "sellers",
      "clients",
      "logistics",
      "administration",
    ])
    expect(operationTabsFor(session)).toEqual([
      "focal-shops",
      "kati-express",
      "marketplace-catalogue",
      "marketplace-disputes",
      "marketplace-quotes",
      "products-to-check",
      "reported-reviews",
      "seller-messages",
      "seller-onboarding",
      "shop-agents",
      "verified-offers",
    ])
  })

  it("adds the focal point's shops to a counter who also holds the role", () => {
    expect(idsFor(sessionWith("comptoir", "point_focal"))).toEqual([
      "pilotage",
      "focal",
      "commerce",
      "catalogue",
      "sellers",
      "clients",
      "logistics",
      "finance",
      "marketing",
      "administration",
    ])
  })

  it("admits an item when any one of the caller's roles satisfies its gate", () => {
    expect(idsFor(sessionWith("livreur", "comptoir"))).toEqual(idsFor(sessionWith("comptoir")))
  })
})

describe("admin navigation model", () => {
  it("structures each business domain with direct operational destinations", () => {
    const children = (id: string) => adminNavigationItems.find(item => item.id === id)?.children?.map(item => item.id)

    expect(children("commerce")).toEqual(["orders", "quotes", "marketplace-quotes"])
    expect(children("catalogue")).toEqual([
      "products",
      "taxonomy",
      "products-to-check",
      "catalogue-moderation",
      "catalogue-offers",
      "verified-offers",
    ])
    expect(children("sellers")).toEqual([
      "seller-onboarding",
      "shop-agents",
      "seller-messages",
      "focal-points",
      "seller-trust",
    ])
    expect(children("clients")).toEqual([
      "customer-directory",
      "customer-assistance",
      "customer-requests",
      "kati-review",
      "reported-reviews",
      "disputes",
    ])
    expect(children("logistics")).toEqual([
      "kati-express",
      "delivery-fees",
      "agency-route-fees",
      "localities",
      "order-services",
      "refused-lines",
    ])
    expect(children("finance")).toEqual([
      "cash-registers",
      "payment-gateway",
      "seller-finance",
      "installment-plans",
      "kati-points",
    ])
    expect(children("marketing")).toEqual([
      "content",
      "site-texts",
      "outbound-notifications",
      "marketplace-advertising",
    ])
    expect(children("administration")).toEqual([
      "team",
      "user-accounts",
      "audit",
      "settings",
      "marketplace-pilot",
      "legal-closure",
    ])
  })

  it("shows the KatiMarket manager the direction's menu, without the audit or seller finance (12 November 2026)", () => {
    const allIds = (session: PublicSession) =>
      visibleAdminNavigationItems(session).flatMap(item => [item.id, ...(item.children ?? []).map(child => child.id)])
    const direction = allIds(sessionWith("direction"))
    const manager = allIds(sessionWith("gestionnaire"))
    expect(manager).not.toContain("audit")
    expect(manager).not.toContain("seller-finance")
    expect(direction.filter(id => id !== "audit" && id !== "seller-finance")).toEqual(manager)
  })

  it("keeps the audit to the direction alone (12 November 2026)", () => {
    const audit = adminNavigationItems
      .find(item => item.id === "administration")
      ?.children?.find(item => item.id === "audit")
    expect(audit?.roles).toEqual(["direction"])
  })

  it("matches an operations child against its exact tab", () => {
    const sellerTrust = adminNavigationItems
      .find(item => item.id === "sellers")
      ?.children?.find(item => item.id === "seller-trust")

    expect(sellerTrust).toBeDefined()
    expect(
      isAdminNavigationItemActive(sellerTrust!, {
        name: "operations",
        path: "/operations",
        query: { tab: "seller-trust" },
      }),
    ).toBe(true)
    expect(
      isAdminNavigationItemActive(sellerTrust!, {
        name: "operations",
        path: "/operations",
        query: { tab: "seller-onboarding" },
      }),
    ).toBe(false)
  })

  it("provides one dedicated sidebar link for every operations selector module", () => {
    const links = adminNavigationItems.flatMap(item => item.children ?? [])
    const operationTabs = links.flatMap(link => (typeof link.query?.tab === "string" ? [link.query.tab] : [])).sort()

    expect(operationTabs).toEqual(
      [
        "agency-route-fees",
        "cash-registers",
        "customer-requests",
        "delivery-fees",
        "focal-points",
        "focal-shops",
        "installment-plans",
        "kati-express",
        "kati-points",
        "kati-review",
        "legal-closure",
        "localities",
        "marketplace-advertising",
        "marketplace-catalogue",
        "marketplace-disputes",
        "marketplace-offers",
        "marketplace-pilot",
        "marketplace-quotes",
        "marketplace-categories",
        "order-services",
        "outbound-notifications",
        "payment-gateway",
        "products-to-check",
        "refused-lines",
        "reported-reviews",
        "seller-finance",
        "seller-messages",
        "seller-onboarding",
        "seller-trust",
        "shop-agents",
        "verified-offers",
      ].sort(),
    )
    expect(operationsDomainByTab["kati-review"]).toBe("clients")
    expect(operationsDomainByTab["kati-points"]).toBe("finance")
    for (const link of links.filter(link => typeof link.query?.tab === "string")) {
      expect(link.routeNames).toContain("operations")
      expect(operationsDomainByTab[link.query!.tab as string]).toBeDefined()
    }
  })

  it("keeps destination ids and deep links unique", () => {
    const unique = (values: string[]) => new Set(values).size === values.length

    expect(unique(adminNavigationItems.map(item => item.id))).toBe(true)
    expect(unique(adminNavigationItems.map(item => item.to))).toBe(true)
  })

  it("derives every label from the admin navigation locale domain", () => {
    for (const item of adminNavigationItems) expect(item.labelKey).toBe(`admin.navigation.${item.id}`)
  })

  it.each([
    ["seller-onboarding", "sellers"],
    ["delivery-fees", "logistics"],
    ["kati-express", "logistics"],
    ["seller-finance", "finance"],
  ] as const)("activates only %s's business domain on its Operations deep link", (tab, expectedId) => {
    const active = adminNavigationItems.filter(item =>
      isAdminNavigationItemActive(item, {
        name: "operations",
        path: "/operations",
        query: { tab },
      }),
    )

    expect(active.map(item => item.id)).toEqual([expectedId])
  })
})
