import { describe, expect, it } from "vitest";
import { assertStrongPassword } from "@/lib/server/auth/password";
import { ZD } from "@/lib/client/zd-api";

// One rule set, checked both server-side (assertStrongPassword, the gate) and client-side
// (ZD.passwordStrength, the meter) — they must never disagree about what "strong enough" means.

describe("assertStrongPassword", () => {
  it("accepts a password with all four rules met", () => {
    expect(() => assertStrongPassword("Correct-Horse9")).not.toThrow();
  });

  it.each([
    ["short", "Ab1!"],
    ["no lowercase", "ALLUPPERCASE1!"],
    ["no uppercase", "alllowercase1!"],
    ["no digit", "NoDigitsHere!"],
    ["no symbol", "NoSymbolHere1"],
  ])("rejects a password with %s", (_why, password) => {
    expect(() => assertStrongPassword(password)).toThrow();
  });
});

describe("ZD.passwordStrength", () => {
  it("scores 0 for an empty password and lists every rule as missing", () => {
    const result = ZD.passwordStrength("");
    expect(result.score).toBe(0);
    expect(result.missing).toHaveLength(5);
    expect(result.label).toBe("");
  });

  it("scores 5 and reports nothing missing for a password that satisfies every rule", () => {
    const result = ZD.passwordStrength("Correct-Horse9");
    expect(result.score).toBe(5);
    expect(result.missing).toHaveLength(0);
    expect(result.label).toBe("Strong");
  });

  it("agrees with assertStrongPassword on what passes", () => {
    const cases = ["Correct-Horse9", "short", "ALLUPPERCASE1!", "alllowercase1!", "NoDigitsHere!", "NoSymbolHere1"];
    for (const password of cases) {
      const passes = ZD.passwordStrength(password).missing.length === 0;
      let threw = false;
      try {
        assertStrongPassword(password);
      } catch {
        threw = true;
      }
      expect(passes, password).toBe(!threw);
    }
  });
});
