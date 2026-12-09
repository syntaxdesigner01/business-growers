import { describe, expect, it } from "vitest";
import { parseEnv } from "@/lib/server/env";

const base = { SESSION_SECRET: "x".repeat(32), FIREBASE_PROJECT_ID: "demo" };

describe("parseEnv", () => {
  it("accepts the emulator without a service account", () => {
    expect(parseEnv({ ...base, FIRESTORE_EMULATOR_HOST: "127.0.0.1:8085" }).FIREBASE_PROJECT_ID).toBe("demo");
  });

  it("needs a service account without the emulator", () => {
    expect(() => parseEnv(base)).toThrow(/FIREBASE_CLIENT_EMAIL.*FIREBASE_PRIVATE_KEY/);
  });

  it("refuses the emulator in production", () => {
    expect(() => parseEnv({ ...base, FIRESTORE_EMULATOR_HOST: "x", VERCEL_ENV: "production" })).toThrow(/production/);
  });

  it("names a short secret without printing it", () => {
    const run = () => parseEnv({ ...base, SESSION_SECRET: "hunter2", FIRESTORE_EMULATOR_HOST: "x" });
    expect(run).toThrow(/SESSION_SECRET/);
    expect(run).not.toThrow(/hunter2/);
  });
});
