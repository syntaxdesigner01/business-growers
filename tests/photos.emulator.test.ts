import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/server/db";
import { imageType } from "@/lib/server/photos/photos";
import { seed } from "@/scripts/seed-data";
import { Browser } from "./browser";

// Photos are identity data. Cloudinary is replaced by a fake here, so these tests prove how the
// app uses it (private uploads, content checks, a gate in front of every read), not Cloudinary.
// Needs `npm run emulator`.
vi.stubEnv("CLOUDINARY_CLOUD_NAME", "demo-cloud");
vi.stubEnv("CLOUDINARY_API_KEY", "key");
vi.stubEnv("CLOUDINARY_API_SECRET", "secret");
vi.mock("@/lib/server/mail/mailer", () => ({ isMailConfigured: () => false, sendMail: vi.fn(async () => false) }));
vi.mock("@/lib/server/mail/defer", () => ({ defer: (task: () => Promise<void>) => void task() }));

const cloud = vi.hoisted(() => ({
  uploads: [] as { options: Record<string, unknown>; bytes: Uint8Array }[],
  destroyed: [] as string[],
  stored: new Map<string, Uint8Array>(),
}));
vi.mock("cloudinary", () => ({
  v2: {
    config: () => undefined,
    uploader: {
      upload_stream: (options: Record<string, string>, done: (e: unknown, r?: { public_id: string }) => void) => ({
        end: (bytes: Uint8Array) => {
          const publicId = `${options.folder}/${options.public_id}`;
          cloud.uploads.push({ options, bytes });
          cloud.stored.set(publicId, bytes);
          done(null, { public_id: publicId });
        },
      }),
      destroy: async (publicId: string) => void cloud.destroyed.push(publicId),
    },
    url: (publicId: string) => `https://res.cloudinary.com/demo-cloud/image/authenticated/s--sig--/${publicId}`,
  },
}));
const realFetch = globalThis.fetch;
vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = String(input);
  if (!url.startsWith("https://res.cloudinary.com/")) return realFetch(input, init);
  const bytes = cloud.stored.get(url.split("/s--sig--/")[1]);
  return bytes ? new Response(Buffer.from(bytes)) : new Response("gone", { status: 404 });
});

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 9]);
const SAVER = 3;

const form = (fields: Record<string, string>, file?: { bytes: Uint8Array; name: string; type: string }) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.append(key, value);
  if (file) data.append("photo", new File([Buffer.from(file.bytes)], file.name, { type: file.type }));
  return data;
};
const kyc = (id: number, file?: Parameters<typeof form>[1]) =>
  office.post(`/customers/${id}/kyc`, form({ nin: "12345678901" }, file));
const stored = async (id: number) => (await db().collection("customer_kyc").doc(String(id)).get()).data();

let office: Browser;
let admin: Browser;
let agent: Browser;

beforeAll(async () => {
  const base = `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${process.env.FIREBASE_PROJECT_ID}`;
  await realFetch(`${base}/databases/(default)/documents`, { method: "DELETE" });
  await seed(db());
  office = await Browser.signIn("superadmin@businessgrowers.local", "super12345");
  admin = await Browser.signIn("admin@businessgrowers.local", "admin12345", "admin");
  agent = await Browser.signIn("ifunanya@businessgrowers.local", "Collect0r!", true);
});

beforeEach(() => {
  cloud.uploads.length = 0;
  cloud.destroyed.length = 0;
});

describe("what counts as a photo", () => {
  it("is decided by the file's own bytes", () => {
    expect(imageType(JPEG)).toBe("image/jpeg");
    expect(imageType(PNG)).toBe("image/png");
    expect(imageType(new TextEncoder().encode("GIF89a"))).toBeNull();
    expect(imageType(new TextEncoder().encode("<?php echo 1;"))).toBeNull();
  });
});

describe("uploading", () => {
  it("stores a JPEG privately and keeps only its id", async () => {
    expect((await kyc(SAVER, { bytes: JPEG, name: "me.jpg", type: "image/jpeg" })).status).toBe(200);

    expect(cloud.uploads).toHaveLength(1);
    expect(cloud.uploads[0].options).toMatchObject({ type: "authenticated", folder: "business-growers/customers" });
    expect(Array.from(cloud.uploads[0].bytes)).toEqual(Array.from(JPEG));
    expect((await stored(SAVER))!.photo_path).toMatch(/^business-growers\/customers\/[0-9a-f]{32}$/);
    expect((await stored(SAVER))!.nin).toBe("12345678901");
  });

  it("refuses a file that only claims to be an image, a GIF, or one over 2MB", async () => {
    const script = new TextEncoder().encode("<?php system($_GET['c']); ?>");
    const big = new Uint8Array(2 * 1024 * 1024 + 1);
    big.set(JPEG);
    for (const [name, file] of [
      ["disguised", { bytes: script, name: "x.jpg", type: "image/jpeg" }],
      ["gif", { bytes: new TextEncoder().encode("GIF89a.."), name: "x.png", type: "image/png" }],
      ["large", { bytes: big, name: "x.jpg", type: "image/jpeg" }],
    ] as const) {
      expect((await kyc(2, file)).status, name).toBe(400);
    }
    expect(cloud.uploads).toHaveLength(0);
    expect((await stored(2))?.photo_path ?? null).toBeNull();
  });

  it("takes the old photo away when a new one replaces it", async () => {
    await kyc(4, { bytes: JPEG, name: "a.jpg", type: "image/jpeg" });
    const first = (await stored(4))!.photo_path;
    await kyc(4, { bytes: PNG, name: "b.png", type: "image/png" });
    expect((await stored(4))!.photo_path).not.toBe(first);
    expect(cloud.destroyed).toEqual([first]);
  });

  it("does not leave a photo behind when the save itself fails", async () => {
    const result = await kyc(999999, { bytes: JPEG, name: "a.jpg", type: "image/jpeg" });
    expect(result.status).toBe(404);
    expect(cloud.destroyed).toEqual([cloud.uploads[0].options.folder + "/" + cloud.uploads[0].options.public_id]);
  });

  it("works for a new staff member too, and cleans up if they cannot be created", async () => {
    const person = { full_name: "Ada New", phone: "08031112222", email: "ada.new@x.test", role: "admin", password: "A-Long-Password9!" };
    const made = await office.post("/staff", form(person, { bytes: PNG, name: "p.png", type: "image/png" }));
    expect(made.status).toBe(201);
    expect(cloud.uploads[0].options.folder).toBe("business-growers/staff");
    expect(String((await db().collection("staff_kyc").doc(String(made.data.id)).get()).data()!.photo_path)).toMatch(/^business-growers\/staff\//);

    cloud.destroyed.length = 0;
    const again = await office.post("/staff", form({ ...person, phone: "08033334444" }, { bytes: JPEG, name: "p.jpg", type: "image/jpeg" }));
    expect(again.status).toBe(409);
    expect(cloud.destroyed).toHaveLength(1);
  });
});

describe("looking at a photo", () => {
  beforeAll(async () => {
    await kyc(SAVER, { bytes: JPEG, name: "me.jpg", type: "image/jpeg" });
  });

  it("gives the screen a link to our own gate, never a Cloudinary id or address", async () => {
    const result = await office.get(`/customers/${SAVER}`);
    expect(result.data.kyc.photo_path).toBe(`/api/photos/customer/${SAVER}`);
    expect(JSON.stringify(result.data)).not.toMatch(/business-growers|cloudinary/i);
  });

  it("is served to the office as the image it really is", async () => {
    const image = await admin.get(`/photos/customer/${SAVER}`);
    expect(image).toMatchObject({ status: 200, type: "image/jpeg" });
    expect(Array.from(image.bytes)).toEqual(Array.from(JPEG));
  });

  it("is refused to a collector and to someone not signed in", async () => {
    expect((await agent.get(`/photos/customer/${SAVER}`)).status).toBe(403);
    expect((await (await Browser.open()).get(`/photos/customer/${SAVER}`)).status).toBe(401);
  });

  it("keeps staff photos for the super admin", async () => {
    await db().collection("staff_kyc").doc("3").set({ staff_id: 3, photo_path: [...cloud.stored.keys()][0] });
    expect((await admin.get("/photos/staff/3")).status).toBe(403);
    expect((await office.get("/photos/staff/3")).status).toBe(200);
  });

  it("says so when there is no photo, or a made-up kind", async () => {
    expect((await admin.get("/photos/customer/12")).status).toBe(404);
    expect((await admin.get("/photos/secret/3")).status).toBe(404);
  });

  it("will not fetch an id this app did not make", async () => {
    await db().collection("customer_kyc").doc("5").set({ customer_id: 5, photo_path: "../../other/folder/thing" });
    expect((await admin.get("/photos/customer/5")).status).toBe(404);
  });
});
