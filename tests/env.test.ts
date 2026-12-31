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

  // This rule took the live site down: mail was configured in production without APP_URL, so
  // env() threw on every request and all three sign-in doors returned 500 together. It was the
  // only rule in the file with no test.
  it("needs APP_URL once mail is configured in production", () => {
    const live = { ...base, FIREBASE_CLIENT_EMAIL: "a@b.c", FIREBASE_PRIVATE_KEY: "k", VERCEL_ENV: "production" };
    expect(() => parseEnv({ ...live, MAIL_HOST: "smtp.example.com" })).toThrow(/APP_URL/);
    expect(parseEnv({ ...live, MAIL_HOST: "smtp.example.com", APP_URL: "https://example.com" }).APP_URL)
      .toBe("https://example.com");
  });

  it("leaves mail alone when there is no mail, and outside production", () => {
    const live = { ...base, FIREBASE_CLIENT_EMAIL: "a@b.c", FIREBASE_PRIVATE_KEY: "k", VERCEL_ENV: "production" };
    // No mail host: nothing is sending links, so nothing needs an address to put in them.
    expect(() => parseEnv(live)).not.toThrow();
    // A preview deploy can have mail without a public address.
    expect(() => parseEnv({ ...base, FIRESTORE_EMULATOR_HOST: "x", MAIL_HOST: "smtp.example.com" })).not.toThrow();
  });

  it("refuses an APP_URL that is not a full address", () => {
    expect(() => parseEnv({ ...base, FIRESTORE_EMULATOR_HOST: "x", APP_URL: "businessgrow.com.ng" }))
      .toThrow(/APP_URL/);
  });

  it("names a short secret without printing it", () => {
    const run = () => parseEnv({ ...base, SESSION_SECRET: "hunter2", FIRESTORE_EMULATOR_HOST: "x" });
    expect(run).toThrow(/SESSION_SECRET/);
    expect(run).not.toThrow(/hunter2/);
  });
});
