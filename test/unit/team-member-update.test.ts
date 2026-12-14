import { describe, expect, it } from "vitest"
import { buildTeamMemberUpdate } from "../../app/utils/team-member-update"

describe("buildTeamMemberUpdate", () => {
  it("trims editable contact values and preserves roles for another member", () => {
    expect(
      buildTeamMemberUpdate({
        name: "  New name  ",
        email: "  NEW@EXAMPLE.COM ",
        telephone: " 677000002 ",
        comptoirs: ["Akwa"],
        roles: ["direction", "comptoir"],
        allowRoleEdit: true,
        allowEmailChange: true,
      }),
    ).toEqual({
      nom: "New name",
      courriel: "new@example.com",
      telephone: "677000002",
      comptoirs: ["Akwa"],
      roles: ["direction", "comptoir"],
    })
  })

  it("turns a cleared phone into null, keeps an empty perimeter as [], and omits roles for self-edit", () => {
    expect(
      buildTeamMemberUpdate({
        name: "Member",
        email: "member@example.com",
        telephone: "   ",
        comptoirs: [],
        roles: ["direction"],
        allowRoleEdit: false,
        allowEmailChange: false,
      }),
    ).toEqual({
      nom: "Member",
      telephone: null,
      comptoirs: [],
    })
  })

  it("rejects a name that is empty after trimming", () => {
    expect(
      buildTeamMemberUpdate({
        name: "  ",
        email: "member@example.com",
        telephone: "677000001",
        comptoirs: ["Akwa"],
        roles: [],
        allowRoleEdit: true,
        allowEmailChange: true,
      }),
    ).toBeNull()
  })

  it("only sends the changed email when the caller can change it", () => {
    expect(
      buildTeamMemberUpdate({
        name: "Member",
        email: "  NEW@EXAMPLE.COM ",
        telephone: "",
        comptoirs: [],
        roles: ["comptoir"],
        allowRoleEdit: false,
        allowEmailChange: true,
      }),
    ).toMatchObject({ courriel: "new@example.com" })

    expect(
      buildTeamMemberUpdate({
        name: "Member",
        email: "new@example.com",
        telephone: "",
        comptoirs: [],
        roles: ["comptoir"],
        allowRoleEdit: false,
        allowEmailChange: false,
      }),
    ).not.toHaveProperty("courriel")
  })
})
