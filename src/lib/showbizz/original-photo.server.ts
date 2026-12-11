import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { head } from "@vercel/blob";
import { generateClientTokenFromReadWriteToken } from "@vercel/blob/client";
import type { Sql } from "../db.ts";
import { recordAudit } from "./admin.server.ts";

const MAX_BYTES = 20 * 1024 * 1024;
const extensions: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
type Ticket = { userId: string; vehicleId: string; id: string; pathname: string; contentType: string; byteSize: number; expires: number };

function secret() {
  const token = process.env.BLOB_READ_WRITE_TOKEN?.trim();
  if (!token) throw new Error("Photo storage is not configured.");
  return token;
}
function signature(payload: string) {
  return createHmac("sha256", secret()).update("showbizz-original-photo:" + payload).digest("base64url");
}
function readTicket(ticket: string, userId: string): Ticket {
  if (typeof ticket !== "string" || ticket.length > 4096) throw new Error("Invalid photo upload ticket.");
  const [payload, sig, extra] = ticket.split(".");
  if (!payload || !sig || extra !== undefined) throw new Error("Invalid photo upload ticket.");
  const a = Buffer.from(sig), b = Buffer.from(signature(payload));
  if (a.length !== b.length || !timingSafeEqual(a, b)) throw new Error("Invalid photo upload ticket.");
  const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Ticket;
  if (data.userId !== userId || Date.now() > data.expires) throw new Error("Photo upload authorization expired. Select the photo again.");
  return data;
}

export async function prepareOriginalVehiclePhoto(sql: Sql, userId: string, input: { vehicleId: string; contentType: string; byteSize: number }) {
  if (!input || typeof input.vehicleId !== "string" || !input.vehicleId || !Object.hasOwn(extensions, input.contentType) ||
      !Number.isSafeInteger(input.byteSize) || input.byteSize < 12 || input.byteSize > MAX_BYTES) {
    throw new Error("Choose a JPEG, PNG or WebP photograph up to 20 MB.");
  }
  const vehicle = await sql<{ id: string }>`select id from vehicle where id = ${input.vehicleId} limit 1`;
  if (!vehicle[0]) throw new Error("Save the car before uploading its photos.");
  const id = randomUUID();
  const pathname = "vehicles/" + id + "." + extensions[input.contentType];
  const data: Ticket = { userId, vehicleId: input.vehicleId, id, pathname, contentType: input.contentType, byteSize: input.byteSize, expires: Date.now() + 30 * 60 * 1000 };
  const payload = Buffer.from(JSON.stringify(data)).toString("base64url");
  const token = await generateClientTokenFromReadWriteToken({
    token: secret(), pathname, allowedContentTypes: [input.contentType],
    maximumSizeInBytes: input.byteSize, addRandomSuffix: false, allowOverwrite: false,
    validUntil: Date.now() + 15 * 60 * 1000,
  });
  return { pathname, token, ticket: payload + "." + signature(payload) };
}

export async function attachOriginalVehiclePhoto(sql: Sql, userId: string, input: { ticket: string; url: string }) {
  const t = readTicket(input?.ticket, userId);
  // Query the exact authorized path with our own storage credentials, not an arbitrary client URL.
  const blob = await head(t.pathname, { token: secret() });
  const url = new URL(blob.url);
  if (blob.url !== input.url || blob.pathname !== t.pathname || blob.size !== t.byteSize ||
      blob.contentType !== t.contentType || url.protocol !== "https:" ||
      !url.hostname.endsWith(".public.blob.vercel-storage.com") || blob.url.length > 300) {
    throw new Error("Uploaded photo could not be verified. Please retry.");
  }
  // Verify signature bytes without downloading the complete original file.
  const response = await fetch(blob.url, { headers: { Range: "bytes=0-11" }, redirect: "error" });
  if (!response.ok || !response.body) throw new Error("Uploaded photo is not publicly readable.");
  const reader = response.body.getReader();
  let bytes = Buffer.alloc(0);
  try {
    while (bytes.length < 12) {
      const next = await reader.read();
      if (next.done) break;
      bytes = Buffer.concat([bytes, Buffer.from(next.value).subarray(0, 12 - bytes.length)]);
    }
  } finally { await reader.cancel().catch(() => undefined); }
  const valid = bytes.length >= 12 && (
    t.contentType === "image/jpeg" ? bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255 :
    t.contentType === "image/png" ? bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10])) :
    bytes.toString("ascii",0,4) === "RIFF" && bytes.toString("ascii",8,12) === "WEBP"
  );
  if (!valid) throw new Error("Uploaded file does not match its image format.");
  await sql.transaction(async (tx) => {
    const rows = await tx<{ title: string }>`select title from vehicle where id = ${t.vehicleId} for update`;
    if (!rows[0]) throw new Error("Car no longer exists.");
    const existing = await tx<{ id: string }>`select id from vehicle_image where id = ${t.id}`;
    if (existing[0]) return;
    const order = await tx<{ next_order: number }>`select coalesce(max(sort_order), -1) + 1 as next_order from vehicle_image where vehicle_id = ${t.vehicleId}`;
    const alt = rows[0].title.trim().slice(0, 180) || "Vehicle photograph";
    await tx`insert into vehicle_image (id, vehicle_id, storage_key, alt, sort_order, content_type, byte_size)
      values (${t.id}, ${t.vehicleId}, ${blob.url}, ${alt}, ${Number(order[0]?.next_order ?? 0)}, ${t.contentType}, ${t.byteSize})`;
    await recordAudit(tx, userId, "vehicle.image.upload", "vehicle_image", t.id);
  });
  return { ok: true as const, imageId: t.id, publicUrl: blob.url };
}
