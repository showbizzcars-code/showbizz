import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { head } from "@vercel/blob";
import { generateClientTokenFromReadWriteToken } from "@vercel/blob/client";

const LIMIT = 20 * 1024 * 1024;
const MIME: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
type Grant = { pathname: string; contentType: string; byteSize: number; fileName: string; expires: number; ipHash: string | null };

function secret(): string {
  const token = process.env.BLOB_READ_WRITE_TOKEN?.trim();
  if (!token) throw new Error("Photo storage is temporarily unavailable.");
  return token;
}
function sign(payload: string): string {
  return createHmac("sha256", secret()).update("showbizz-host-car-photo:" + payload).digest("base64url");
}
function verify(ticket: string, expectedIp: string | null): Grant {
  if (typeof ticket !== "string" || ticket.length > 2048) throw new Error("Invalid photo ticket.");
  const [payload, mac, extra] = ticket.split(".");
  if (!payload || !mac || extra !== undefined) throw new Error("Invalid photo ticket.");
  const expected = Buffer.from(sign(payload));
  const supplied = Buffer.from(mac);
  if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) throw new Error("Invalid photo ticket.");
  const grant = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Grant;
  if (grant.expires < Date.now() || grant.ipHash !== expectedIp) throw new Error("Photo upload session expired. Select the photo again.");
  if (!grant.pathname?.startsWith("host-cars/") || !Object.hasOwn(MIME, grant.contentType) ||
      !Number.isSafeInteger(grant.byteSize) || grant.byteSize < 12 || grant.byteSize > LIMIT) {
    throw new Error("Invalid photo ticket.");
  }
  return grant;
}
export async function authorizeHostCarPhoto(input: { fileName: string; contentType: string; byteSize: number }, ipHash: string | null) {
  if (!input || typeof input.fileName !== "string" || !Object.hasOwn(MIME, input.contentType) ||
      !Number.isSafeInteger(input.byteSize) || input.byteSize < 12 || input.byteSize > LIMIT) {
    throw new Error("Choose a JPEG, PNG or WebP photo up to 20 MB.");
  }
  const fileName = input.fileName.trim().slice(0, 180) || "car-photo";
  const pathname = "host-cars/" + randomUUID() + "." + MIME[input.contentType];
  const grant: Grant = {
    pathname, fileName, contentType: input.contentType, byteSize: input.byteSize,
    expires: Date.now() + 12 * 60 * 1000, ipHash,
  };
  const payload = Buffer.from(JSON.stringify(grant)).toString("base64url");
  const token = await generateClientTokenFromReadWriteToken({
    token: secret(), pathname, allowedContentTypes: [input.contentType],
    maximumSizeInBytes: input.byteSize, addRandomSuffix: false,
    allowOverwrite: false, validUntil: Date.now() + 5 * 60 * 1000,
  });
  return { pathname, token, ticket: payload + "." + sign(payload) };
}

export async function confirmHostCarPhoto(input: { ticket: string; url: string }, ipHash: string | null) {
  const grant = verify(input?.ticket, ipHash);
  const blob = await head(grant.pathname, { token: secret() });
  if (blob.pathname !== grant.pathname || blob.url !== input.url ||
      blob.contentType !== grant.contentType || blob.size !== grant.byteSize ||
      blob.url.length > 300) throw new Error("Photo upload could not be verified. Retry the photo.");
  const url = new URL(blob.url);
  if (url.protocol !== "https:" || !url.hostname.endsWith(".public.blob.vercel-storage.com")) {
    throw new Error("Photo upload address is invalid.");
  }
  // Check actual file magic bytes while keeping the full photograph intact.
  const response = await fetch(blob.url, { headers: { Range: "bytes=0-11" }, redirect: "error" });
  if (!response.ok || !response.body) throw new Error("Photo could not be accessed.");
  const reader = response.body.getReader();
  let sample = Buffer.alloc(0);
  try {
    while (sample.length < 12) {
      const chunk = await reader.read();
      if (chunk.done) break;
      sample = Buffer.concat([sample, Buffer.from(chunk.value).subarray(0, 12 - sample.length)]);
    }
  } finally { await reader.cancel().catch(() => undefined); }
  const valid = sample.length >= 12 && (
    grant.contentType === "image/jpeg" ? sample[0] === 255 && sample[1] === 216 && sample[2] === 255 :
    grant.contentType === "image/png" ? sample.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])) :
    sample.toString("ascii",0,4) === "RIFF" && sample.toString("ascii",8,12) === "WEBP"
  );
  if (!valid) throw new Error("Selected file is not a valid image.");
  return { storageKey: blob.url, publicUrl: blob.url, fileName: grant.fileName,
    contentType: grant.contentType as "image/jpeg" | "image/png" | "image/webp", byteSize: grant.byteSize };
}
