import "server-only";
import { randomBytes } from "node:crypto";
import { v2 as cloudinary } from "cloudinary";
import { HttpError } from "../api/errors";
import type { Input } from "../api/input";
import { env } from "../env";

// Saver and staff photos are identity data. They are uploaded to Cloudinary as `authenticated`
// assets, which cannot be fetched without a signature, and the browser only ever gets them
// through GET /api/photos/..., which checks the sign-in first. The database keeps just the
// Cloudinary public id, never a link.

export type PhotoKind = "customer" | "staff";

const MAX_BYTES = 2 * 1024 * 1024;
const FOLDER: Record<PhotoKind, string> = { customer: "business-growers/customers", staff: "business-growers/staff" };
/** What a public id we made looks like. Anything else is refused before it reaches Cloudinary. */
const OURS = /^business-growers\/(customers|staff)\/[0-9a-f]{32}$/;

const JPEG = [0xff, 0xd8, 0xff];
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const startsWith = (bytes: Uint8Array, magic: number[]) => magic.every((byte, i) => bytes[i] === byte);

/** The file's own first bytes decide what it is. Its name and declared type are the sender's word. */
export function imageType(bytes: Uint8Array): "image/jpeg" | "image/png" | null {
  if (startsWith(bytes, JPEG)) return "image/jpeg";
  if (startsWith(bytes, PNG)) return "image/png";
  return null;
}

function configured(): boolean {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = env();
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) return false;
  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
    secure: true,
  });
  return true;
}

/** Checks a photo's size and content, then stores it. Returns the Cloudinary public id. */
export async function storePhoto(file: File, kind: PhotoKind): Promise<string> {
  if (file.size > MAX_BYTES) throw HttpError.badRequest("The photo is too large — keep it under 2MB.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes.length > MAX_BYTES) throw HttpError.badRequest("The photo is too large — keep it under 2MB.");
  if (imageType(bytes) === null) throw HttpError.badRequest("The photo must be a JPEG or PNG image.");
  if (!configured()) throw HttpError.unavailable("Photo uploads are not set up yet. Save without a photo for now.");

  const publicId = randomBytes(16).toString("hex");
  try {
    const result = await new Promise<{ public_id: string }>((resolve, reject) => {
      cloudinary.uploader
        .upload_stream(
          { folder: FOLDER[kind], public_id: publicId, type: "authenticated", resource_type: "image", overwrite: false },
          (error, uploaded) => (uploaded ? resolve(uploaded) : reject(error ?? new Error("Upload failed."))),
        )
        .end(Buffer.from(bytes));
    });
    return result.public_id;
  } catch (error) {
    console.error("[bg-photos]", error);
    throw HttpError.badRequest("The photo failed to upload. Try again.");
  }
}

/** The `photo` field of a multipart request: its public id once stored, or null if none was sent. */
export async function photoFrom(input: Input, kind: PhotoKind): Promise<string | null> {
  const sent = input.form?.get("photo");
  if (!sent || typeof sent === "string" || sent.size === 0) return null;
  return storePhoto(sent, kind);
}

/** Best effort: a photo that could not be removed is only an unused file, never a wrong record. */
export async function removePhoto(publicId: string | null | undefined): Promise<void> {
  if (!publicId || !OURS.test(publicId) || !configured()) return;
  try {
    await cloudinary.uploader.destroy(publicId, { type: "authenticated", resource_type: "image", invalidate: true });
  } catch (error) {
    console.error("[bg-photos]", error);
  }
}

/** Fetches a stored photo for the server to hand on. Never returns a link to the caller. */
export async function readPhoto(publicId: string): Promise<{ bytes: Uint8Array; type: string }> {
  if (!OURS.test(publicId)) throw HttpError.notFound("There is no photo on file.");
  if (!configured()) throw HttpError.unavailable("Photos are not set up yet.");
  const url = cloudinary.url(publicId, { type: "authenticated", resource_type: "image", sign_url: true, secure: true });
  const response = await fetch(url);
  if (!response.ok) throw HttpError.notFound("There is no photo on file.");
  const bytes = new Uint8Array(await response.arrayBuffer());
  // Served as what the bytes are, whatever Cloudinary says.
  const type = imageType(bytes);
  if (type === null) throw HttpError.notFound("There is no photo on file.");
  return { bytes, type };
}
