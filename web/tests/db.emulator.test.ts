import { describe, expect, it } from "vitest";
import { can } from "@/lib/server/auth/permissions";
import { databaseStatus, db } from "@/lib/server/db";

// Needs `npm run emulator`.
describe("Firestore emulator", () => {
  it("is reachable", async () => {
    expect(await databaseStatus()).toEqual({ ok: true });
  });

  it("reads the permission matrix", async () => {
    await db().collection("role_permissions").doc("admin").set({ approve_withdrawals: true, manage_staff: false });
    const admin = { id: 2, role: "admin" as const, name: "Admin" };
    expect(await can(admin, "approve_withdrawals")).toBe(true);
    expect(await can(admin, "manage_staff")).toBe(false);
    expect(await can(admin, "unknown")).toBe(false);
    expect(await can({ ...admin, role: "super_admin" }, "manage_staff")).toBe(true);
    await db().collection("role_permissions").doc("admin").delete();
  });

  it("refuses a browser-style read", async () => {
    const url = "http://127.0.0.1:8085/v1/projects/demo-business-growers/databases/(default)/documents/settings";
    expect((await fetch(url)).status).toBe(403);
  });
});
