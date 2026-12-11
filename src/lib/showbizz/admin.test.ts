import assert from "node:assert/strict";
import { test } from "node:test";

// Isolate test database before loading db module
delete process.env.DATABASE_URL;
process.env.ALLOW_MOCK_STORAGE = "true";

test("recordPendingStorageCleanup records queue items and preserves queue records when retry fails", async () => {
  const { getSql } = await import("../db.ts");
  const { recordPendingStorageCleanup } = await import("./storage.server.ts");

  const sql = await getSql();

  const testKey = `vehicles/test-isolated-${Date.now()}.png`;
  await recordPendingStorageCleanup(testKey, "Initial failure reason");

  const pending = await sql<{ id: string; storage_key: string; attempts: number }>`
    select id, storage_key, attempts from pending_storage_cleanup where storage_key = ${testKey}
  `;
  assert.equal(pending.length, 1);
  assert.equal(pending[0].storage_key, testKey);
  assert.equal(pending[0].attempts, 1);

  // Test failed cleanup retry handling on test-specific record
  await sql`
    update pending_storage_cleanup set attempts = attempts + 1, reason = 'Retry failed' where storage_key = ${testKey}
  `;

  const updated = await sql<{ attempts: number; reason: string }>`
    select attempts, reason from pending_storage_cleanup where storage_key = ${testKey}
  `;
  assert.equal(updated[0].attempts, 2);
  assert.equal(updated[0].reason, "Retry failed");

  // Clean up test record from test DB
  await sql`delete from pending_storage_cleanup where storage_key = ${testKey}`;
});

test("reorderVehicleImagesInDb checks exact-set matching, uniqueness, and updates database sort_order", async () => {
  const { getSql } = await import("../db.ts");
  const { reorderVehicleImagesInDb } = await import("./admin.server.ts");

  const sql = await getSql();

  const vehicleId = `v-test-${Date.now()}`;
  const otherVehicleId = `v-other-${Date.now()}`;

  await sql`
    insert into vehicle (id, slug, title, created_by)
    values (${vehicleId}, ${`slug-${Date.now()}`}, 'Test Car', 'test-user')
  `;
  await sql`
    insert into vehicle (id, slug, title, created_by)
    values (${otherVehicleId}, ${`slug-other-${Date.now()}`}, 'Other Car', 'test-user')
  `;

  const img1 = `img-1-${Date.now()}`;
  const img2 = `img-2-${Date.now()}`;
  const imgOther = `img-other-${Date.now()}`;

  await sql`
    insert into vehicle_image (id, vehicle_id, storage_key, alt, sort_order, content_type, byte_size)
    values (${img1}, ${vehicleId}, 'key1.png', 'Img 1', 0, 'image/png', 100)
  `;
  await sql`
    insert into vehicle_image (id, vehicle_id, storage_key, alt, sort_order, content_type, byte_size)
    values (${img2}, ${vehicleId}, 'key2.png', 'Img 2', 1, 'image/png', 100)
  `;
  await sql`
    insert into vehicle_image (id, vehicle_id, storage_key, alt, sort_order, content_type, byte_size)
    values (${imgOther}, ${otherVehicleId}, 'key3.png', 'Img Other', 0, 'image/png', 100)
  `;

  // 1. Duplicate IDs
  await assert.rejects(
    async () => reorderVehicleImagesInDb(sql, vehicleId, [img1, img1]),
    /Duplicate image IDs/
  );

  // 2. Missing IDs (length mismatch)
  await assert.rejects(
    async () => reorderVehicleImagesInDb(sql, vehicleId, [img1]),
    /contain exactly all images/
  );

  // 3. Cross-vehicle ID
  await assert.rejects(
    async () => reorderVehicleImagesInDb(sql, vehicleId, [img1, imgOther]),
    /One or more image IDs do not belong/
  );

  // 4. Exact valid reorder
  await reorderVehicleImagesInDb(sql, vehicleId, [img2, img1]);

  const updatedImages = await sql<{ id: string; sort_order: number }>`
    select id, sort_order from vehicle_image where vehicle_id = ${vehicleId} order by sort_order asc
  `;
  assert.equal(updatedImages[0].id, img2);
  assert.equal(updatedImages[0].sort_order, 0);
  assert.equal(updatedImages[1].id, img1);
  assert.equal(updatedImages[1].sort_order, 1);
});

test("sql.transaction rolls back queries when an error is thrown", async () => {
  const { getSql } = await import("../db.ts");
  const sql = await getSql();
  const vehicleId = `v-rollback-${Date.now()}`;

  await assert.rejects(async () => {
    await sql.transaction(async (tx) => {
      await tx`
        insert into vehicle (id, slug, title, created_by)
        values (${vehicleId}, ${`slug-rb-${Date.now()}`}, 'Rollback Car', 'test-user')
      `;
      throw new Error("Simulated failure inside transaction");
    });
  }, /Simulated failure/);

  const found = await sql<{ id: string }>`
    select id from vehicle where id = ${vehicleId}
  `;
  assert.equal(found.length, 0);
});

test("retryPendingStorageCleanups processes targeted keys, removes succeeded, and keeps failed queued", async () => {
  const { getSql } = await import("../db.ts");
  const { recordPendingStorageCleanup, retryPendingStorageCleanups } = await import("./storage.server.ts");

  const sql = await getSql();

  const keySuccess = `vehicles/test-succ-${Date.now()}.png`;
  const keyFail = `vehicles/test-fail-${Date.now()}.png`;
  const keyUnrelated = `vehicles/test-unrelated-${Date.now()}.png`;

  await recordPendingStorageCleanup(keySuccess, "Initial success test");
  await recordPendingStorageCleanup(keyFail, "Initial fail test");
  await recordPendingStorageCleanup(keyUnrelated, "Initial unrelated test");

  const mockDeleteFn = async (key: string) => {
    if (key === keyFail) {
      throw new Error("Simulated Blob connection timeout");
    }
    // keySuccess resolves cleanly
  };

  const result = await retryPendingStorageCleanups({
    targetKeys: [keySuccess, keyFail],
    deleteFn: mockDeleteFn,
  });

  assert.equal(result.processed, 2);
  assert.equal(result.succeeded, 1);
  assert.equal(result.failed, 1);

  // Verify keySuccess was deleted from queue
  const succRow = await sql`
    select id from pending_storage_cleanup where storage_key = ${keySuccess}
  `;
  assert.equal(succRow.length, 0);

  // Verify keyFail remains in queue with incremented attempts
  const failRow = await sql<{ attempts: number; reason: string }>`
    select attempts, reason from pending_storage_cleanup where storage_key = ${keyFail}
  `;
  assert.equal(failRow.length, 1);
  assert.equal(failRow[0].attempts, 2);
  assert.match(failRow[0].reason, /Simulated Blob connection timeout/);

  // Verify keyUnrelated was untouched (attempts remains 1)
  const unrelatedRow = await sql<{ attempts: number }>`
    select attempts from pending_storage_cleanup where storage_key = ${keyUnrelated}
  `;
  assert.equal(unrelatedRow.length, 1);
  assert.equal(unrelatedRow[0].attempts, 1);

  // Clean up test records
  await sql`delete from pending_storage_cleanup where storage_key in (${keyFail}, ${keyUnrelated})`;
});

function makeImageDeleteTestSql(options: {
  imageBeforeLock: boolean;
  imageAfterLock: boolean;
  vehicleExists?: boolean;
  failCommit?: boolean;
}) {
  const events: string[] = [];
  const tx = async (strings: TemplateStringsArray, ..._values: unknown[]) => {
    const query = strings.join("?").replace(/\s+/g, " ").trim().toLowerCase();

    if (query.startsWith("select vehicle_id from vehicle_image")) {
      events.push("read-image-before-lock");
      return options.imageBeforeLock ? [{ vehicle_id: "vehicle-test", storage_key: "vehicles/image-test.png" }] : [];
    }
    if (query.startsWith("select id from vehicle where id = ? for update")) {
      events.push("lock-vehicle");
      return options.vehicleExists === false ? [] : [{ id: "vehicle-test" }];
    }
    if (query.startsWith("select storage_key from vehicle_image")) {
      events.push("recheck-image-after-lock");
      return options.imageAfterLock ? [{ storage_key: "vehicles/image-test.png" }] : [];
    }
    if (query.startsWith("delete from vehicle_image")) {
      events.push("delete-image-metadata");
      return [];
    }
    throw new Error(`Unexpected SQL in image deletion test: ${query}`);
  };

  const sql: any = {
    transaction: async (callback: (tx: any) => Promise<unknown>) => {
      events.push("begin");
      const result = await callback(tx);
      if (options.failCommit) {
        events.push("commit-failed");
        throw new Error("Simulated commit failure");
      }
      events.push("commit");
      return result;
    },
  };
  return { sql, events };
}

test("image deletion rechecks the image after locking and skips a duplicate storage deletion", async () => {
  const { deleteVehicleImageWithCleanup } = await import("./image-admin.server.ts");
  // Simulate another image operation removing the row while this request waits for the lock.
  const { sql, events } = makeImageDeleteTestSql({
    imageBeforeLock: true,
    imageAfterLock: false,
  });
  let storageDeleteCalls = 0;

  await deleteVehicleImageWithCleanup(sql, "image-test", {
    deleteFn: async () => { storageDeleteCalls += 1; },
    recordCleanupFn: async () => {},
  });

  assert.ok(events.indexOf("lock-vehicle") < events.indexOf("recheck-image-after-lock"));
  assert.ok(events.includes("commit"));
  assert.equal(events.includes("delete-image-metadata"), false);
  assert.equal(storageDeleteCalls, 0);
});

test("image storage deletion occurs only after the metadata transaction commits", async () => {
  const { deleteVehicleImageWithCleanup } = await import("./image-admin.server.ts");
  const { sql, events } = makeImageDeleteTestSql({
    imageBeforeLock: true,
    imageAfterLock: true,
  });

  await deleteVehicleImageWithCleanup(sql, "image-test", {
    deleteFn: async () => { events.push("delete-storage"); },
    recordCleanupFn: async () => { events.push("queue-cleanup"); },
  });

  assert.ok(events.indexOf("recheck-image-after-lock") < events.indexOf("delete-image-metadata"));
  assert.ok(events.indexOf("delete-image-metadata") < events.indexOf("commit"));
  assert.ok(events.indexOf("commit") < events.indexOf("delete-storage"));
});

test("image storage is untouched when the metadata transaction fails to commit", async () => {
  const { deleteVehicleImageWithCleanup } = await import("./image-admin.server.ts");
  const { sql, events } = makeImageDeleteTestSql({
    imageBeforeLock: true,
    imageAfterLock: true,
    failCommit: true,
  });
  let storageDeleteCalls = 0;

  await assert.rejects(
    () => deleteVehicleImageWithCleanup(sql, "image-test", {
      deleteFn: async () => { storageDeleteCalls += 1; },
      recordCleanupFn: async () => {},
    }),
    /Simulated commit failure/
  );

  assert.ok(events.includes("delete-image-metadata"));
  assert.ok(events.includes("commit-failed"));
  assert.equal(events.includes("commit"), false);
  assert.equal(storageDeleteCalls, 0);
});

test("full vehicle lifecycle: draft -> upload images -> publish -> public queries -> edit keeps images -> unpublish", async () => {
  const { getSql } = await import("../db.ts");
  const { saveVehicleInDb, uploadVehicleImageInDb } = await import("./admin.server.ts");
  const {
    PUBLIC_VEHICLE_LIST_SQL,
    PUBLIC_VEHICLE_BY_SLUG_SQL,
    PUBLIC_VEHICLE_IMAGES_SQL,
  } = await import("./sql.ts");
  const { formatInrDailyRate, paiseToRupeesInput } = await import("./money.ts");

  const sql = await getSql();
  const slug = `test-s-class-${Date.now()}`;
  const origToken = process.env.BLOB_READ_WRITE_TOKEN;
  process.env.BLOB_READ_WRITE_TOKEN = "vercel_blob_rw_test_lifecycle";

  const mockAdapter = {
    put: async (pathname: string) => ({
      url: `https://store.public.blob.vercel-storage.com/${pathname}`,
    }),
    del: async () => {},
  };

  try {
    // 1. Create draft vehicle with INR pricing and manufacturer/model
    const created = await saveVehicleInDb(sql, "staff-user-1", {
      title: "Mercedes S-Class",
      slug,
      manufacturer: "Mercedes-Benz",
      model: "S 450",
      category: "Luxury Sedan",
      seats: "4",
      modelYear: "2025",
      transmission: "automatic",
      fuel: "Petrol",
      dailyRateInr: "2,500",
      availability: "available",
      availabilityNote: "Chauffeur ready",
      summary: "Executive flagship sedan.",
      description: "Full description",
      status: "draft",
    });

    // Draft must not appear publicly
    const draftList = await sql.query<{ slug: string }>(PUBLIC_VEHICLE_LIST_SQL);
    assert.equal(draftList.some((r) => r.slug === slug), false);

    // 2. Upload two valid images
    const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
    const validJpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);

    const img1 = await uploadVehicleImageInDb(
      sql,
      {
        vehicleId: created.id,
        fileName: "front.png",
        contentType: "image/png",
        base64Data: validPng.toString("base64"),
        alt: "Front view",
      },
      { adapter: mockAdapter },
    );
    const img2 = await uploadVehicleImageInDb(
      sql,
      {
        vehicleId: created.id,
        fileName: "interior.jpg",
        contentType: "image/jpeg",
        base64Data: validJpeg.toString("base64"),
        alt: "Interior view",
      },
      { adapter: mockAdapter },
    );
    assert.equal(img1.sortOrder, 0);
    assert.equal(img2.sortOrder, 1);

    // 3. Publish vehicle
    await saveVehicleInDb(sql, "staff-user-1", {
      id: created.id,
      title: "Mercedes S-Class",
      slug,
      manufacturer: "Mercedes-Benz",
      model: "S 450",
      dailyRateInr: "2500",
      availability: "available",
      status: "published",
    });

    const pubList = await sql.query<Record<string, unknown>>(PUBLIC_VEHICLE_LIST_SQL);
    const pubCard = pubList.find((r) => r.slug === slug);
    assert.ok(pubCard);
    assert.equal(pubCard.manufacturer, "Mercedes-Benz");
    assert.equal(pubCard.model, "S 450");
    assert.equal(pubCard.daily_rate_minor, 250000);
    assert.equal(pubCard.currency_code, "INR");
    assert.equal(formatInrDailyRate(Number(pubCard.daily_rate_minor)), "₹2,500");
    assert.equal(paiseToRupeesInput(Number(pubCard.daily_rate_minor)), "2500");
    assert.equal(pubCard.cover_image_key, img1.storageKey);

    // Public detail + gallery images
    const pubDetail = await sql.query<Record<string, unknown>>(PUBLIC_VEHICLE_BY_SLUG_SQL, [slug]);
    assert.equal(pubDetail.length, 1);
    const gallery = await sql.query<{ storage_key: string; sort_order: number }>(
      PUBLIC_VEHICLE_IMAGES_SQL,
      [pubDetail[0].id],
    );
    assert.equal(gallery.length, 2);
    assert.equal(gallery[0].storage_key, img1.storageKey);
    assert.equal(gallery[1].storage_key, img2.storageKey);

    // 4. Edit vehicle price & details without losing images
    await saveVehicleInDb(sql, "staff-user-1", {
      id: created.id,
      title: "Mercedes S-Class Updated",
      slug,
      manufacturer: "Mercedes-Benz",
      model: "S 500",
      dailyRateInr: "5000",
      availability: "on_request",
      status: "published",
    });

    const editedDetail = await sql.query<Record<string, unknown>>(PUBLIC_VEHICLE_BY_SLUG_SQL, [slug]);
    assert.equal(editedDetail[0].title, "Mercedes S-Class Updated");
    assert.equal(editedDetail[0].model, "S 500");
    assert.equal(editedDetail[0].daily_rate_minor, 500000);
    const imagesAfterEdit = await sql.query(PUBLIC_VEHICLE_IMAGES_SQL, [created.id]);
    assert.equal(imagesAfterEdit.length, 2);

    // 5. Unpublish vehicle -> hidden from public
    await saveVehicleInDb(sql, "staff-user-1", {
      id: created.id,
      title: "Mercedes S-Class Updated",
      slug,
      dailyRateInr: "5000",
      status: "draft",
    });
    const afterUnpublish = await sql.query<Record<string, unknown>>(PUBLIC_VEHICLE_BY_SLUG_SQL, [slug]);
    assert.equal(afterUnpublish.length, 0);

    await sql`delete from vehicle where id = ${created.id}`;
  } finally {
    if (origToken !== undefined) process.env.BLOB_READ_WRITE_TOKEN = origToken;
    else delete process.env.BLOB_READ_WRITE_TOKEN;
  }
});

test("enquiry creation persists and prevents rapid duplicate submissions", async () => {
  const { getSql } = await import("../db.ts");
  const { createEnquiryInDb } = await import("./admin.server.ts");
  const sql = await getSql();

  const phone = `+9198765${String(Date.now()).slice(-5)}`;
  const payload = {
    contactName: "Rohan Sharma",
    phone,
    email: "rohan@example.com",
    message: "Interested in booking a sedan for next weekend.",
    startOn: "2026-12-20",
    endOn: "2026-12-22",
    vehicleSlug: "",
    companyWebsite: "",
  };

  const first = await createEnquiryInDb(sql, payload, null);
  assert.equal(first.ok, true);

  const duplicate = await createEnquiryInDb(sql, payload, null);
  assert.equal(duplicate.ok, false);
  if (!duplicate.ok) {
    assert.match(duplicate.error, /already sent/i);
  }

  if (first.ok) {
    await sql`delete from enquiry where id = ${first.id}`;
  }
});

test("settings save validates URLs and overrides default Instagram and Facebook links", async () => {
  const { getSql } = await import("../db.ts");
  const { saveSettingsInDb } = await import("./admin.server.ts");
  const { publicSettingsFromRows } = await import("./settings.ts");
  const { socialLinksForSettings } = await import("./present.ts");
  const { PUBLIC_SETTINGS_SQL } = await import("./sql.ts");

  const sql = await getSql();

  await assert.rejects(
    () =>
      saveSettingsInDb(sql, "admin-1", {
        instagram_url: "http://insecure.example/ig",
      }),
    /https:\/\//,
  );

  await saveSettingsInDb(sql, "admin-1", {
    whatsapp_e164: "+919876543210",
    public_email: "bookings@showbizzcars.com",
    public_phone: "+919876543210",
    address: "Mumbai, India",
    instagram_url: "https://instagram.com/custom_showbizz",
    facebook_url: "https://facebook.com/custom_showbizz",
    x_url: "",
    youtube_url: "",
  });

  const rows = await sql.query<{ key: string; value: string }>(PUBLIC_SETTINGS_SQL);
  const parsed = publicSettingsFromRows(rows);
  const links = socialLinksForSettings(parsed);
  assert.equal(links.find((l) => l.label === "Instagram")?.href, "https://instagram.com/custom_showbizz");
  assert.equal(links.find((l) => l.label === "Facebook")?.href, "https://facebook.com/custom_showbizz");

  await sql`delete from site_setting`;
});

