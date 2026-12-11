import { createHash, randomBytes } from "node:crypto";
import { del, put } from "@vercel/blob";
import { isValidHttpsImageUrl, publicImageUrl } from "./server-env.server.ts";

export type ImageUploadInput = {
  fileName: string;
  contentType: string;
  byteSize: number;
  buffer: Buffer;
};

export type StoredImageResult = {
  storageKey: string;
  publicUrl: string | null;
  contentType: string;
  byteSize: number;
};

export type BlobAdapter = {
  put: (
    pathname: string,
    body: Buffer,
    options: { access: "public"; token: string; contentType: string; addRandomSuffix: boolean },
  ) => Promise<{ url: string }>;
  del: (urlOrPathname: string, options: { token: string }) => Promise<void>;
};

const defaultBlobAdapter: BlobAdapter = {
  put: (pathname, body, options) => put(pathname, body, options),
  del: (urlOrPathname, options) => del(urlOrPathname, options),
};

const ALLOWED_CONTENT_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
export const MAX_IMAGE_BYTE_SIZE = 5 * 1024 * 1024; // 5 MB limit

export function validateImageInput(
  contentType: string,
  byteSize: number,
  buffer?: Buffer,
): { ok: true } | { ok: false; error: string } {
  if (!ALLOWED_CONTENT_TYPES.has(contentType)) {
    return { ok: false, error: "Only JPEG, PNG, and WebP images are allowed." };
  }
  if (!Number.isFinite(byteSize) || byteSize <= 0 || byteSize > MAX_IMAGE_BYTE_SIZE) {
    return { ok: false, error: "Image file size must be between 1 byte and 5 MB." };
  }

  if (buffer) {
    if (buffer.length !== byteSize) {
      return { ok: false, error: "Image byte size does not match uploaded buffer." };
    }
    if (buffer.length < 12) {
      return { ok: false, error: "Image buffer is too short to verify format." };
    }

    if (contentType === "image/jpeg") {
      if (buffer[0] !== 0xff || buffer[1] !== 0xd8 || buffer[2] !== 0xff) {
        return { ok: false, error: "File contents do not match JPEG image format." };
      }
    } else if (contentType === "image/png") {
      const pngHeader = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
      const match = pngHeader.every((b, i) => buffer[i] === b);
      if (!match) {
        return { ok: false, error: "File contents do not match PNG image format." };
      }
    } else if (contentType === "image/webp") {
      const riff = buffer.subarray(0, 4).toString("ascii");
      const webp = buffer.subarray(8, 12).toString("ascii");
      if (riff !== "RIFF" || webp !== "WEBP") {
        return { ok: false, error: "File contents do not match WebP image format." };
      }
    }
  }

  return { ok: true };
}

export type StorageFolderPrefix = "vehicles" | "host-cars";

export function generateStorageKey(
  fileName: string,
  contentType: string,
  prefix: StorageFolderPrefix = "vehicles",
): string {
  const ext = contentType === "image/jpeg" ? "jpg" : contentType === "image/png" ? "png" : "webp";
  const hash = createHash("sha256")
    .update(fileName + randomBytes(16).toString("hex") + Date.now())
    .digest("hex")
    .slice(0, 16);
  return `${prefix}/${Date.now()}-${hash}.${ext}`;
}

function getBlobToken(): string | undefined {
  const token = process.env.BLOB_READ_WRITE_TOKEN?.trim();
  return token || undefined;
}

export function isValidStorageKey(storageKey: string): boolean {
  const trimmed = storageKey.trim();
  if (!trimmed || trimmed.length > 300) return false;
  if (trimmed.startsWith("https://")) {
    return isValidHttpsImageUrl(trimmed);
  }
  return /^[a-zA-Z0-9/_.-]+$/.test(trimmed) && !trimmed.includes("..");
}

export function isHostCarStorageKey(storageKey: string): boolean {
  const trimmed = storageKey.trim();
  if (!isValidStorageKey(trimmed)) return false;
  if (trimmed.startsWith("host-cars/")) return true;
  if (trimmed.startsWith("https://")) {
    try {
      const url = new URL(trimmed);
      return url.pathname.includes("/host-cars/");
    } catch {
      return false;
    }
  }
  return false;
}

export async function uploadImageToStorage(
  input: ImageUploadInput,
  options?: { adapter?: BlobAdapter; folderPrefix?: StorageFolderPrefix },
): Promise<StoredImageResult> {
  const validation = validateImageInput(input.contentType, input.byteSize, input.buffer);
  if (!validation.ok) {
    throw new Error(validation.error);
  }

  const pathname = generateStorageKey(input.fileName, input.contentType, options?.folderPrefix ?? "vehicles");
  const token = getBlobToken();
  const adapter = options?.adapter ?? defaultBlobAdapter;

  let storageKey = pathname;

  if (token) {
    const blob = await adapter.put(pathname, input.buffer, {
      access: "public",
      token,
      contentType: input.contentType,
      addRandomSuffix: false,
    });
    if (!blob?.url || !isValidHttpsImageUrl(blob.url)) {
      throw new Error("Vercel Blob upload did not return a valid HTTPS URL.");
    }
    if (blob.url.length > 300) {
      throw new Error("Vercel Blob URL exceeds storage key limit.");
    }
    storageKey = blob.url;
  } else {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "Vercel Blob storage is not configured for production image persistence. Set BLOB_READ_WRITE_TOKEN in environment variables.",
      );
    }
    const isMockAllowed = process.env.ALLOW_MOCK_STORAGE === "true" || process.env.NODE_ENV === "test";
    if (!isMockAllowed) {
      throw new Error(
        "Vercel Blob storage is not configured. Set BLOB_READ_WRITE_TOKEN in environment variables or set ALLOW_MOCK_STORAGE=true for local development.",
      );
    }
  }

  return {
    storageKey,
    publicUrl: publicImageUrl(storageKey),
    contentType: input.contentType,
    byteSize: input.byteSize,
  };
}

async function sqlClient() {
  const { getSql } = await import("../db.ts");
  return getSql();
}

export async function recordPendingStorageCleanup(storageKey: string, reason = ""): Promise<void> {
  const sql = await sqlClient();
  const id = crypto.randomUUID();
  await sql`
    insert into pending_storage_cleanup (id, storage_key, reason, attempts, created_at, updated_at)
    values (${id}, ${storageKey}, ${reason}, 1, now(), now())
    on conflict (storage_key) do update set
      attempts = pending_storage_cleanup.attempts + 1,
      reason = ${reason},
      updated_at = now()
  `;
}

export async function retryPendingStorageCleanups(opts?: {
  targetKeys?: string[];
  limit?: number;
  deleteFn?: (key: string) => Promise<void>;
}): Promise<{ processed: number; succeeded: number; failed: number }> {
  const sql = await sqlClient();
  const limit = opts?.limit ?? 50;
  const deleteFn = opts?.deleteFn ?? deleteImageFromStorage;

  let pending: { id: string; storage_key: string; attempts: number }[];

  if (opts?.targetKeys && opts.targetKeys.length > 0) {
    pending = await sql<{ id: string; storage_key: string; attempts: number }>`
      select id, storage_key, attempts from pending_storage_cleanup
      where storage_key = any(${opts.targetKeys})
      order by created_at asc limit ${limit}
    `;
  } else {
    pending = await sql<{ id: string; storage_key: string; attempts: number }>`
      select id, storage_key, attempts from pending_storage_cleanup
      order by created_at asc limit ${limit}
    `;
  }

  let succeeded = 0;
  let failed = 0;

  for (const row of pending) {
    try {
      await deleteFn(row.storage_key);
      await sql`delete from pending_storage_cleanup where id = ${row.id}`;
      succeeded += 1;
    } catch (err: unknown) {
      failed += 1;
      const msg = err instanceof Error ? err.message : String(err);
      await sql`
        update pending_storage_cleanup
        set attempts = attempts + 1, reason = ${msg}, updated_at = now()
        where id = ${row.id}
      `;
    }
  }

  return { processed: pending.length, succeeded, failed };
}

export async function deleteImageFromStorage(
  storageKey: string,
  options?: { adapter?: BlobAdapter },
): Promise<void> {
  if (!isValidStorageKey(storageKey)) {
    throw new Error("Invalid storage key format.");
  }

  const token = getBlobToken();
  const adapter = options?.adapter ?? defaultBlobAdapter;

  if (token) {
    try {
      await adapter.del(storageKey, { token });
    } catch (err: unknown) {
      const name = err instanceof Error ? err.name : "";
      if (name === "BlobNotFoundError") {
        return;
      }
      throw err;
    }
    return;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "Vercel Blob storage is not configured for production image persistence. Set BLOB_READ_WRITE_TOKEN in environment variables.",
    );
  }
  const isMockAllowed = process.env.ALLOW_MOCK_STORAGE === "true" || process.env.NODE_ENV === "test";
  if (!isMockAllowed) {
    throw new Error(
      "Vercel Blob storage is not configured. Set BLOB_READ_WRITE_TOKEN in environment variables or set ALLOW_MOCK_STORAGE=true for local development.",
    );
  }
}
