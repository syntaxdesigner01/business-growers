import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";

// A real round trip against your Cloudinary account: upload, read back through a signed address,
// remove. Skipped unless the three CLOUDINARY_ settings are in web/.env.local.
// Run it with: npx vitest run photos.live
if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const ready = Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);

const PNG_1X1 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

describe.skipIf(!ready)("Cloudinary, for real", () => {
  it("stores a private photo, serves it only with a signature, and removes it", async () => {
    // Loaded now, not at the top, so the settings above are read first.
    const { storePhoto, readPhoto, removePhoto } = await import("@/lib/server/photos/photos");
    const { v2: cloudinary } = await import("cloudinary");

    const id = await storePhoto(new File([PNG_1X1], "dot.png", { type: "image/png" }), "customer");
    try {
      expect(id).toMatch(/^business-growers\/customers\/[0-9a-f]{32}$/);

      const photo = await readPhoto(id);
      expect(photo.type).toBe("image/png");
      expect(Array.from(photo.bytes.slice(0, 4))).toEqual([0x89, 0x50, 0x4e, 0x47]);

      // The same address without its signature is refused.
      const bare = `https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/image/authenticated/${id}.png`;
      expect((await fetch(bare)).ok).toBe(false);
    } finally {
      await removePhoto(id);
    }
    // Gone from the account. (The CDN may keep serving a cached copy for a while, so ask the API.)
    await expect(cloudinary.api.resource(id, { type: "authenticated" })).rejects.toBeDefined();
  }, 60_000);
});
