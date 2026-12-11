import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      // "server-only" throws outside a Next server build; in tests it does nothing.
      "server-only": path("./tests/server-only.ts"),
      "@": path("."),
    },
  },
  test: {
    environment: "node",
    env: {
      SESSION_SECRET: "test-secret-that-is-at-least-32-characters",
      // Not the dev project: tests wipe their data and must not touch yours.
      FIREBASE_PROJECT_ID: "demo-business-growers-test",
      FIRESTORE_EMULATOR_HOST: "127.0.0.1:8085",
    },
  },
});
