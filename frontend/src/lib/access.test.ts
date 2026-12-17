import { describe, expect, it } from "vitest";
import { canAccessRoute, isUserRole } from "@/lib/access";

describe("portal access policy", () => {
  it("exposes audit only to auditors", () => {
    expect(canAccessRoute(["auditor"], "/auditoria")).toBe(true);
    expect(canAccessRoute(["network-manager"], "/auditoria")).toBe(false);
  });

  it("does not expose clinical records to network managers", () => {
    expect(canAccessRoute(["network-manager"], "/episodios")).toBe(false);
    expect(canAccessRoute(["patient"], "/episodios")).toBe(true);
  });

  it("rejects unknown Cognito groups", () => {
    expect(isUserRole("administrator")).toBe(false);
    expect(isUserRole("specialist")).toBe(true);
  });
});
