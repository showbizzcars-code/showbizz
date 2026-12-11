import assert from "node:assert/strict";
import { test } from "node:test";
import {
  validateImageInput,
  generateStorageKey,
  uploadImageToStorage,
  deleteImageFromStorage,
  isValidStorageKey,
  type BlobAdapter,
} from "./storage.server.ts";
import { publicImageUrl } from "./server-env.server.ts";

test("validateImageInput accepts valid JPEG, PNG, WebP up to 5MB with correct magic bytes", () => {
  const validJpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);
  assert.deepEqual(validateImageInput("image/jpeg", validJpeg.length, validJpeg), { ok: true });

  const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
  assert.deepEqual(validateImageInput("image/png", validPng.length, validPng), { ok: true });

  const validWebp = Buffer.from("RIFF1234WEBPVP8 ", "ascii");
  assert.deepEqual(validateImageInput("image/webp", validWebp.length, validWebp), { ok: true });
});

test("validateImageInput rejects mismatched magic bytes and buffer length mismatches", () => {
  const fakeJpegWithPngBytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
  const res = validateImageInput("image/jpeg", fakeJpegWithPngBytes.length, fakeJpegWithPngBytes);
  assert.equal(res.ok, false);
  if (!res.ok) {
    assert.match(res.error, /JPEG image format/);
  }

  const mismatchSize = validateImageInput("image/jpeg", 999, fakeJpegWithPngBytes);
  assert.equal(mismatchSize.ok, false);
});

test("validateImageInput rejects unsupported content types and sizes over 5MB", () => {
  const invalidType = validateImageInput("image/gif", 1024);
  assert.equal(invalidType.ok, false);

  const oversized = validateImageInput("image/jpeg", 6 * 1024 * 1024);
  assert.equal(oversized.ok, false);

  const empty = validateImageInput("image/jpeg", 0);
  assert.equal(empty.ok, false);
});

test("generateStorageKey outputs expected format without directory traversal", () => {
  const key = generateStorageKey("../test.png", "image/png");
  assert.ok(key.startsWith("vehicles/"));
  assert.ok(key.endsWith(".png"));
  assert.ok(!key.includes(".."));
});

test("isValidStorageKey and publicImageUrl validate Vercel Blob HTTPS URLs", () => {
  const blobUrl = "https://abc123.public.blob.vercel-storage.com/vehicles/123-abc.jpg";
  assert.equal(isValidStorageKey(blobUrl), true);
  assert.equal(publicImageUrl(blobUrl), blobUrl);
  assert.equal(isValidStorageKey("https://user:pass@evil.example/a.jpg"), false);
  assert.equal(isValidStorageKey("../secret.jpg"), false);
  assert.equal(publicImageUrl("http://insecure.example/a.jpg"), null);
  assert.equal(publicImageUrl("vehicles/legacy-relative-key.jpg"), null);
});

test("uploadImageToStorage and deleteImageFromStorage use Vercel Blob adapter when BLOB_READ_WRITE_TOKEN is set", async () => {
  const origToken = process.env.BLOB_READ_WRITE_TOKEN;
  process.env.BLOB_READ_WRITE_TOKEN = "vercel_blob_rw_test_token";

  const putCalls: Array<{ pathname: string; contentType: string; token: string }> = [];
  const delCalls: Array<{ urlOrPathname: string; token: string }> = [];

  const adapter: BlobAdapter = {
    put: async (pathname, _body, opts) => {
      putCalls.push({ pathname, contentType: opts.contentType, token: opts.token });
      return { url: `https://store.public.blob.vercel-storage.com/${pathname}` };
    },
    del: async (urlOrPathname, opts) => {
      delCalls.push({ urlOrPathname, token: opts.token });
    },
  };

  const validJpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);

  try {
    const stored = await uploadImageToStorage(
      {
        fileName: "car.jpg",
        contentType: "image/jpeg",
        byteSize: validJpeg.length,
        buffer: validJpeg,
      },
      { adapter },
    );

    assert.equal(putCalls.length, 1);
    assert.equal(putCalls[0].contentType, "image/jpeg");
    assert.equal(putCalls[0].token, "vercel_blob_rw_test_token");
    assert.ok(stored.storageKey.startsWith("https://store.public.blob.vercel-storage.com/vehicles/"));
    assert.equal(stored.publicUrl, stored.storageKey);

    await deleteImageFromStorage(stored.storageKey, { adapter });
    assert.equal(delCalls.length, 1);
    assert.equal(delCalls[0].urlOrPathname, stored.storageKey);
  } finally {
    if (origToken !== undefined) process.env.BLOB_READ_WRITE_TOKEN = origToken;
    else delete process.env.BLOB_READ_WRITE_TOKEN;
  }
});

test("uploadImageToStorage throws when unconfigured without ALLOW_MOCK_STORAGE", async () => {
  const origEnv = process.env.NODE_ENV;
  const origMock = process.env.ALLOW_MOCK_STORAGE;
  const origToken = process.env.BLOB_READ_WRITE_TOKEN;
  process.env.NODE_ENV = "development";
  delete process.env.ALLOW_MOCK_STORAGE;
  delete process.env.BLOB_READ_WRITE_TOKEN;

  const validJpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);

  try {
    await assert.rejects(
      async () => {
        await uploadImageToStorage({
          fileName: "test.jpg",
          contentType: "image/jpeg",
          byteSize: validJpeg.length,
          buffer: validJpeg,
        });
      },
      /Vercel Blob storage is not configured/,
    );
  } finally {
    process.env.NODE_ENV = origEnv;
    if (origMock !== undefined) process.env.ALLOW_MOCK_STORAGE = origMock;
    if (origToken !== undefined) process.env.BLOB_READ_WRITE_TOKEN = origToken;
  }
});

test("uploadImageToStorage rejects mock mode in production", async () => {
  const origEnv = process.env.NODE_ENV;
  const origMock = process.env.ALLOW_MOCK_STORAGE;
  const origToken = process.env.BLOB_READ_WRITE_TOKEN;

  process.env.NODE_ENV = "production";
  process.env.ALLOW_MOCK_STORAGE = "true";
  delete process.env.BLOB_READ_WRITE_TOKEN;

  const validJpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);

  try {
    await assert.rejects(
      async () => {
        await uploadImageToStorage({
          fileName: "test.jpg",
          contentType: "image/jpeg",
          byteSize: validJpeg.length,
          buffer: validJpeg,
        });
      },
      /Vercel Blob storage is not configured for production/,
    );
  } finally {
    process.env.NODE_ENV = origEnv;
    if (origMock !== undefined) process.env.ALLOW_MOCK_STORAGE = origMock; else delete process.env.ALLOW_MOCK_STORAGE;
    if (origToken !== undefined) process.env.BLOB_READ_WRITE_TOKEN = origToken;
  }
});
