import type { Sql } from "../db.ts";
import {
  COLLABORATION_TYPE_OPTIONS,
  RENTAL_ARRANGEMENT_OPTIONS,
  isEnquiryCategory,
  parseCarBusinessEnquiry,
  parseCreativeCollaborationEnquiry,
  parseEnquiry,
  parseHostCarEnquiry,
  parsePostInput,
  parseSettingsInput,
  parseVehicleInput,
  type EnquiryCategory,
} from "./validate.ts";
import { ENQUIRY_HOURLY_LIMIT, ENQUIRY_IP_HOURLY_LIMIT, PUBLIC_SETTING_KEYS } from "./brand.ts";
import {
  uploadImageToStorage,
  deleteImageFromStorage,
  isHostCarStorageKey,
  recordPendingStorageCleanup,
  type BlobAdapter,
} from "./storage.server.ts";

async function checkEnquiryRateLimits(
  sql: Sql,
  phone: string,
  ipHash: string | null,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const phoneCount = await sql<{ n: number }>`
    select count(*) as n from enquiry
    where phone = ${phone} and created_at > now() - interval '1 hour'
  `;
  if (Number(phoneCount[0]?.n ?? 0) >= ENQUIRY_HOURLY_LIMIT) {
    return { ok: false, error: "Please wait before sending another enquiry." };
  }

  if (ipHash) {
    const ipCount = await sql<{ n: number }>`
      select count(*) as n from enquiry
      where ip_hash = ${ipHash} and created_at > now() - interval '1 hour'
    `;
    if (Number(ipCount[0]?.n ?? 0) >= ENQUIRY_IP_HOURLY_LIMIT) {
      return { ok: false, error: "Please wait before sending another enquiry." };
    }
  }

  return { ok: true };
}

export async function createEnquiryInDb(
  sql: Sql,
  data: unknown,
  ipHash: string | null = null,
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const parsed = parseEnquiry(data);
  if (!parsed.ok) return parsed;
  const input = parsed.value;

  const allowed = await checkEnquiryRateLimits(sql, input.phone, ipHash);
  if (!allowed.ok) return allowed;

  let vehicleId: string | null = null;
  if (input.vehicleSlug) {
    const found = await sql<{ id: string }>`
      select id from vehicle where status = 'published' and slug = ${input.vehicleSlug} limit 1
    `;
    if (!found[0]) return { ok: false, error: "That vehicle is not published." };
    vehicleId = found[0].id;
  }

  const duplicate = await sql<{ id: string }>`
    select id from enquiry
    where phone = ${input.phone}
      and category = 'booking'
      and coalesce(vehicle_id, '') = ${vehicleId ?? ""}
      and message = ${input.message}
      and created_at > now() - interval '10 minutes'
    limit 1
  `;
  if (duplicate[0]) {
    return { ok: false, error: "You already sent this enquiry recently. Our team will reply shortly." };
  }

  const id = crypto.randomUUID();
  await sql`
    insert into enquiry (
      id, vehicle_id, category, contact_name, phone, email, message, start_on, end_on, status, ip_hash, metadata
    ) values (
      ${id},
      ${vehicleId},
      'booking',
      ${input.contactName},
      ${input.phone},
      ${input.email || null},
      ${input.message},
      ${input.startOn || null},
      ${input.endOn || null},
      'new',
      ${ipHash},
      '{}'::jsonb
    )
  `;
  return { ok: true, id };
}

function labelForArrangement(value: string): string {
  return RENTAL_ARRANGEMENT_OPTIONS.find((item) => item.value === value)?.label ?? value;
}

function labelForCollaborationType(value: string): string {
  return COLLABORATION_TYPE_OPTIONS.find((item) => item.value === value)?.label ?? value;
}

export async function createPartnershipEnquiryInDb(
  sql: Sql,
  rawPayload: unknown,
  ipHash: string | null = null,
): Promise<{ ok: true; id: string; category: EnquiryCategory } | { ok: false; error: string }> {
  const bag = (rawPayload && typeof rawPayload === "object" ? rawPayload : {}) as Record<string, unknown>;
  const type = bag.type === "creative_collaboration" ? "creative_collaboration" : "car_business_partnership";

  if (type === "car_business_partnership") {
    const parsed = parseCarBusinessEnquiry(bag);
    if (!parsed.ok) return parsed;
    const input = parsed.value;

    const allowed = await checkEnquiryRateLimits(sql, input.phone, ipHash);
    if (!allowed.ok) return allowed;

    const arrangementLabel = labelForArrangement(input.rentalArrangement);
    const message = [
      `Arrangement: ${arrangementLabel}`,
      `Budget: ${input.acquisitionBudget}`,
      `Preferred vehicle: ${input.preferredVehicle}`,
      `Proposal: ${input.proposalDetails}`,
    ]
      .join("\n")
      .slice(0, 2000);

    const duplicate = await sql<{ id: string }>`
      select id from enquiry
      where phone = ${input.phone}
        and category = 'car_business_partnership'
        and message = ${message}
        and created_at > now() - interval '10 minutes'
      limit 1
    `;
    if (duplicate[0]) {
      return { ok: false, error: "You already sent this enquiry recently. Our team will reply shortly." };
    }

    const metadata = {
      enquiryType: "car_business_partnership",
      acquisitionBudget: input.acquisitionBudget,
      rentalArrangement: input.rentalArrangement,
      rentalArrangementLabel: arrangementLabel,
      preferredVehicle: input.preferredVehicle,
      proposalDetails: input.proposalDetails,
    };

    const id = crypto.randomUUID();
    await sql`
      insert into enquiry (
        id, vehicle_id, category, contact_name, phone, email, message, status, ip_hash, metadata
      ) values (
        ${id},
        null,
        'car_business_partnership',
        ${input.contactName},
        ${input.phone},
        ${input.email},
        ${message},
        'new',
        ${ipHash},
        ${JSON.stringify(metadata)}::jsonb
      )
    `;
    return { ok: true, id, category: "car_business_partnership" };
  }

  const parsed = parseCreativeCollaborationEnquiry(bag);
  if (!parsed.ok) return parsed;
  const input = parsed.value;

  const allowed = await checkEnquiryRateLimits(sql, input.phone, ipHash);
  if (!allowed.ok) return allowed;

  const typeLabel = labelForCollaborationType(input.collaborationType);
  const message = [
    `Collaboration type: ${typeLabel}`,
    `Portfolio / Profile: ${input.portfolioUrl}`,
    `Concept: ${input.projectConcept}`,
    input.additionalDetails ? `Additional details: ${input.additionalDetails}` : null,
  ]
    .filter(Boolean)
    .join("\n")
    .slice(0, 2000);

  const duplicate = await sql<{ id: string }>`
    select id from enquiry
    where phone = ${input.phone}
      and category = 'creative_collaboration'
      and message = ${message}
      and created_at > now() - interval '10 minutes'
    limit 1
  `;
  if (duplicate[0]) {
    return { ok: false, error: "You already sent this enquiry recently. Our team will reply shortly." };
  }

  const metadata = {
    enquiryType: "creative_collaboration",
    collaborationType: input.collaborationType,
    collaborationTypeLabel: typeLabel,
    portfolioUrl: input.portfolioUrl,
    projectConcept: input.projectConcept,
    additionalDetails: input.additionalDetails || null,
  };

  const id = crypto.randomUUID();
  await sql`
    insert into enquiry (
      id, vehicle_id, category, contact_name, phone, email, message, status, ip_hash, metadata
    ) values (
      ${id},
      null,
      'creative_collaboration',
      ${input.contactName},
      ${input.phone},
      ${input.email},
      ${message},
      'new',
      ${ipHash},
      ${JSON.stringify(metadata)}::jsonb
    )
  `;
  return { ok: true, id, category: "creative_collaboration" };
}

export async function createHostCarEnquiryInDb(
  sql: Sql,
  data: unknown,
  ipHash: string | null = null,
): Promise<{ ok: true; id: string; photoCount: number } | { ok: false; error: string }> {
  const parsed = parseHostCarEnquiry(data);
  if (!parsed.ok) return parsed;
  const input = parsed.value;

  const allowed = await checkEnquiryRateLimits(sql, input.phone, ipHash);
  if (!allowed.ok) return allowed;

  const vehicleHeadline = `${input.manufacturer} ${input.model} (${input.modelYear})`;
  const message = [
    `Vehicle: ${vehicleHeadline}`,
    `Specs: ${input.transmission}, ${input.fuel}, ${input.odometerKm.toLocaleString("en-IN")} km`,
    `Registration state: ${input.registrationState}`,
    input.notes ? `Notes: ${input.notes}` : null,
  ]
    .filter(Boolean)
    .join("\n")
    .slice(0, 2000);

  const duplicate = await sql<{ id: string }>`
    select id from enquiry
    where phone = ${input.phone}
      and category = 'host_car'
      and message = ${message}
      and created_at > now() - interval '10 minutes'
    limit 1
  `;
  if (duplicate[0]) {
    return { ok: false, error: "You already sent this vehicle submission recently. Our team will reply shortly." };
  }

  const id = crypto.randomUUID();
  const metadata = {
    enquiryType: "host_car",
    manufacturer: input.manufacturer,
    model: input.model,
    modelYear: input.modelYear,
    transmission: input.transmission,
    fuel: input.fuel,
    odometerKm: input.odometerKm,
    registrationState: input.registrationState,
    notes: input.notes || null,
    photoCount: input.photos.length,
  };

  await sql.transaction(async (tx) => {
    await tx`
      insert into enquiry (
        id, vehicle_id, category, contact_name, phone, email, message, status, ip_hash, metadata
      ) values (
        ${id},
        null,
        'host_car',
        ${input.contactName},
        ${input.phone},
        ${input.email},
        ${message},
        'new',
        ${ipHash},
        ${JSON.stringify(metadata)}::jsonb
      )
    `;

    for (let index = 0; index < input.photos.length; index++) {
      const photo = input.photos[index];
      await tx`
        insert into enquiry_photo (
          id, enquiry_id, storage_key, file_name, content_type, byte_size, sort_order
        ) values (
          ${crypto.randomUUID()},
          ${id},
          ${photo.storageKey},
          ${photo.fileName.slice(0, 180)},
          ${photo.contentType},
          ${photo.byteSize},
          ${index}
        )
      `;
    }
  });

  return { ok: true, id, photoCount: input.photos.length };
}

export async function discardHostCarPhotosInStorage(
  storageKeys: string[],
  options?: { adapter?: BlobAdapter },
): Promise<{ discarded: number; failed: number }> {
  const uniqueKeys = Array.from(
    new Set(
      storageKeys
        .map((k) => String(k || "").trim())
        .filter((k) => isHostCarStorageKey(k)),
    ),
  );

  let discarded = 0;
  let failed = 0;

  for (const key of uniqueKeys) {
    try {
      await deleteImageFromStorage(key, options);
      discarded += 1;
    } catch (storageErr: unknown) {
      failed += 1;
      const msg = storageErr instanceof Error ? storageErr.message : String(storageErr);
      await recordPendingStorageCleanup(key, `Host car discard storage error: ${msg}`);
    }
  }

  return { discarded, failed };
}

export type AdminEnquiryPhoto = {
  id: string;
  storage_key: string;
  public_url: string | null;
  file_name: string;
  content_type: string;
  byte_size: number;
};

export type EnquiryMetaValue = string | number | boolean | null;

export type AdminEnquiryItem = {
  id: string;
  category: EnquiryCategory;
  vehicle_id: string | null;
  vehicle_slug: string | null;
  vehicle_title: string | null;
  contact_name: string;
  phone: string;
  email: string | null;
  message: string;
  start_on: string | null;
  end_on: string | null;
  status: string;
  metadata: Record<string, EnquiryMetaValue>;
  photos: AdminEnquiryPhoto[];
  created_at: string;
};

function parseEnquiryMetadata(raw: unknown): Record<string, EnquiryMetaValue> {
  let obj: Record<string, unknown> | null = null;
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    obj = raw as Record<string, unknown>;
  } else if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        obj = parsed as Record<string, unknown>;
      }
    } catch {
      obj = null;
    }
  }
  if (!obj) return {};
  const clean: Record<string, EnquiryMetaValue> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === null || typeof v === "string" || typeof v === "number" || typeof v === "boolean") {
      clean[k] = v;
    } else if (v !== undefined) {
      clean[k] = JSON.stringify(v);
    }
  }
  return clean;
}

export async function listEnquiriesInDb(
  sql: Sql,
  resolveImageUrl: (storageKey: string) => string | null,
  categoryFilter?: string,
): Promise<AdminEnquiryItem[]> {
  const filteredCategory = isEnquiryCategory(categoryFilter) ? categoryFilter : null;

  const rows = filteredCategory
    ? await sql<Record<string, unknown>>`
        select e.*, v.title as vehicle_title, v.slug as vehicle_slug
        from enquiry e
        left join vehicle v on e.vehicle_id = v.id
        where e.category = ${filteredCategory}
        order by e.created_at desc
      `
    : await sql<Record<string, unknown>>`
        select e.*, v.title as vehicle_title, v.slug as vehicle_slug
        from enquiry e
        left join vehicle v on e.vehicle_id = v.id
        order by e.created_at desc
      `;

  const enquiryIds = rows.map((r) => String(r.id));
  const photosByEnquiry = new Map<string, AdminEnquiryPhoto[]>();

  if (enquiryIds.length > 0) {
    const photoRows = await sql<Record<string, unknown>>`
      select id, enquiry_id, storage_key, file_name, content_type, byte_size
      from enquiry_photo
      where enquiry_id = any(${enquiryIds})
      order by sort_order asc, created_at asc
    `;
    for (const p of photoRows) {
      const eId = String(p.enquiry_id);
      const list = photosByEnquiry.get(eId) ?? [];
      const key = String(p.storage_key);
      list.push({
        id: String(p.id),
        storage_key: key,
        public_url: resolveImageUrl(key),
        file_name: String(p.file_name ?? ""),
        content_type: String(p.content_type),
        byte_size: Number(p.byte_size ?? 0),
      });
      photosByEnquiry.set(eId, list);
    }
  }

  return rows.map((r) => {
    const id = String(r.id);
    const category = isEnquiryCategory(r.category) ? r.category : "booking";
    return {
      id,
      category,
      vehicle_id: r.vehicle_id ? String(r.vehicle_id) : null,
      vehicle_slug: r.vehicle_slug ? String(r.vehicle_slug) : null,
      vehicle_title: r.vehicle_title ? String(r.vehicle_title) : null,
      contact_name: String(r.contact_name),
      phone: String(r.phone),
      email: r.email ? String(r.email) : null,
      message: String(r.message),
      start_on: r.start_on ? String(r.start_on) : null,
      end_on: r.end_on ? String(r.end_on) : null,
      status: String(r.status),
      metadata: parseEnquiryMetadata(r.metadata),
      photos: photosByEnquiry.get(id) ?? [],
      created_at: String(r.created_at),
    };
  });
}

export async function recordAudit(
  sql: Sql,
  actorUserId: string,
  action: string,
  entity: string,
  entityId: string | null,
): Promise<void> {
  await sql`
    insert into audit_event (id, actor_user_id, action, entity, entity_id)
    values (${crypto.randomUUID()}, ${actorUserId}, ${action}, ${entity}, ${entityId})
  `;
}

export async function saveVehicleInDb(
  sql: Sql,
  actorUserId: string,
  rawInput: unknown,
): Promise<{ ok: true; id: string }> {
  const parsed = parseVehicleInput(rawInput);
  if (!parsed.ok) throw new Error(parsed.error);
  const input = parsed.value;
  const id = input.id || crypto.randomUUID();

  const conflict = await sql<{ id: string }>`
    select id from vehicle where slug = ${input.slug} and id <> ${id} limit 1
  `;
  if (conflict[0]) {
    throw new Error("A vehicle with this slug already exists. Choose a unique slug.");
  }

  if (input.id) {
    const updated = await sql<{ id: string }>`
      update vehicle set
        slug = ${input.slug},
        title = ${input.title},
        manufacturer = ${input.manufacturer},
        model = ${input.model},
        summary = ${input.summary},
        description = ${input.description},
        category = ${input.category},
        seats = ${input.seats},
        model_year = ${input.modelYear},
        transmission = ${input.transmission},
        fuel = ${input.fuel},
        daily_rate_minor = ${input.dailyRateMinor},
        currency_code = ${input.currencyCode},
        availability = ${input.availability},
        availability_note = ${input.availabilityNote},
        status = ${input.status},
        published_at = case
          when ${input.status} = 'published' then coalesce(published_at, now())
          else null
        end,
        updated_by = ${actorUserId},
        updated_at = now()
      where id = ${id}
      returning id
    `;
    if (!updated[0]) {
      throw new Error("Vehicle not found.");
    }
    await recordAudit(sql, actorUserId, "vehicle.update", "vehicle", id);
  } else {
    const publishedAt = input.status === "published" ? new Date() : null;
    await sql`
      insert into vehicle (
        id, slug, title, manufacturer, model, summary, description, category, seats, model_year,
        transmission, fuel, daily_rate_minor, currency_code, availability,
        availability_note, status, created_by, updated_by, published_at
      ) values (
        ${id}, ${input.slug}, ${input.title}, ${input.manufacturer}, ${input.model},
        ${input.summary}, ${input.description}, ${input.category}, ${input.seats}, ${input.modelYear},
        ${input.transmission}, ${input.fuel}, ${input.dailyRateMinor}, ${input.currencyCode}, ${input.availability},
        ${input.availabilityNote}, ${input.status}, ${actorUserId}, ${actorUserId}, ${publishedAt}
      )
    `;
    await recordAudit(sql, actorUserId, "vehicle.create", "vehicle", id);
  }

  return { ok: true, id };
}

export async function uploadVehicleImageInDb(
  sql: Sql,
  input: {
    vehicleId: string;
    fileName: string;
    contentType: string;
    base64Data: string;
    alt?: string;
  },
  options?: { adapter?: BlobAdapter },
) {
  const vehicleId = String(input.vehicleId || "").trim();
  if (!vehicleId) throw new Error("Vehicle ID is required.");

  // Check vehicle existence before uploading to external storage to avoid orphaned blobs.
  const precheck = await sql<{ id: string; title: string }>`
    select id, title from vehicle where id = ${vehicleId} limit 1
  `;
  if (!precheck[0]) {
    throw new Error("Save the vehicle first before uploading images.");
  }

  const fileName = String(input.fileName || "image.jpg");
  const contentType = String(input.contentType || "");
  const base64Data = String(input.base64Data || "");
  const alt = String(input.alt || precheck[0].title || "Vehicle image").trim().slice(0, 180) || "Vehicle image";

  const buffer = Buffer.from(base64Data, "base64");
  const byteSize = buffer.byteLength;

  const stored = await uploadImageToStorage(
    {
      fileName,
      contentType,
      byteSize,
      buffer,
    },
    options,
  );

  const imageId = crypto.randomUUID();
  let sortOrder = 0;

  try {
    await sql.transaction(async (tx) => {
      const vehicleExists = await tx<{ id: string }>`
        select id from vehicle where id = ${vehicleId} for update
      `;
      if (!vehicleExists[0]) {
        throw new Error("Vehicle not found.");
      }

      const maxRow = await tx<{ next_order: number }>`
        select coalesce(max(sort_order), -1) + 1 as next_order
        from vehicle_image
        where vehicle_id = ${vehicleId}
      `;
      sortOrder = Number(maxRow[0]?.next_order ?? 0);

      await tx`
        insert into vehicle_image (
          id, vehicle_id, storage_key, alt, sort_order, content_type, byte_size
        ) values (
          ${imageId}, ${vehicleId}, ${stored.storageKey}, ${alt}, ${sortOrder}, ${contentType}, ${byteSize}
        )
      `;
    });
  } catch (dbErr: unknown) {
    try {
      await deleteImageFromStorage(stored.storageKey, options);
    } catch (storageErr: unknown) {
      const msg = storageErr instanceof Error ? storageErr.message : String(storageErr);
      await recordPendingStorageCleanup(stored.storageKey, `DB insert failed: ${msg}`);
    }
    throw dbErr;
  }

  return {
    ok: true as const,
    imageId,
    sortOrder,
    ...stored,
  };
}

export async function reorderVehicleImagesInDb(
  sql: Sql,
  vehicleId: string,
  imageIds: string[],
): Promise<void> {
  const uniqueIds = Array.from(new Set(imageIds));
  if (uniqueIds.length !== imageIds.length) {
    throw new Error("Duplicate image IDs provided.");
  }

  await sql.transaction(async (tx) => {
    const vehicleRow = await tx<{ id: string }>`
      select id from vehicle where id = ${vehicleId} for update
    `;
    if (!vehicleRow[0]) {
      throw new Error("Vehicle not found.");
    }

    const existingImages = await tx<{ id: string }>`
      select id from vehicle_image where vehicle_id = ${vehicleId}
    `;

    if (existingImages.length !== imageIds.length) {
      throw new Error("The submitted image IDs list must contain exactly all images belonging to the vehicle.");
    }

    const existingSet = new Set(existingImages.map((img) => img.id));
    const allBelong = imageIds.every((id) => existingSet.has(id));
    if (!allBelong) {
      throw new Error("One or more image IDs do not belong to the specified vehicle.");
    }

    for (let index = 0; index < imageIds.length; index++) {
      const imageId = imageIds[index];
      await tx`
        update vehicle_image set sort_order = ${index} where id = ${imageId} and vehicle_id = ${vehicleId}
      `;
    }
  });
}

export async function savePostInDb(
  sql: Sql,
  actorUserId: string,
  rawInput: unknown,
): Promise<{ ok: true; id: string }> {
  const parsed = parsePostInput(rawInput);
  if (!parsed.ok) throw new Error(parsed.error);
  const input = parsed.value;
  const id = input.id || crypto.randomUUID();

  const conflict = await sql<{ id: string }>`
    select id from blog_post where slug = ${input.slug} and id <> ${id} limit 1
  `;
  if (conflict[0]) {
    throw new Error("A blog post with this slug already exists.");
  }

  if (input.id) {
    const updated = await sql<{ id: string }>`
      update blog_post set
        slug = ${input.slug},
        title = ${input.title},
        excerpt = ${input.excerpt},
        body_markdown = ${input.bodyMarkdown},
        meta_title = ${input.metaTitle},
        meta_description = ${input.metaDescription},
        status = ${input.status},
        published_at = case
          when ${input.status} = 'published' then coalesce(published_at, now())
          else null
        end,
        updated_by = ${actorUserId},
        updated_at = now()
      where id = ${id}
      returning id
    `;
    if (!updated[0]) throw new Error("Blog post not found.");
    await recordAudit(sql, actorUserId, "post.update", "blog_post", id);
  } else {
    const publishedAt = input.status === "published" ? new Date() : null;
    await sql`
      insert into blog_post (
        id, slug, title, excerpt, body_markdown, meta_title, meta_description, status,
        published_at, created_by, updated_by
      ) values (
        ${id}, ${input.slug}, ${input.title}, ${input.excerpt}, ${input.bodyMarkdown},
        ${input.metaTitle}, ${input.metaDescription}, ${input.status},
        ${publishedAt}, ${actorUserId}, ${actorUserId}
      )
    `;
    await recordAudit(sql, actorUserId, "post.create", "blog_post", id);
  }

  return { ok: true, id };
}

export async function saveSettingsInDb(
  sql: Sql,
  actorUserId: string,
  rawSettings: Record<string, string>,
): Promise<{ ok: true }> {
  const parsed = parseSettingsInput(rawSettings);
  if (!parsed.ok) throw new Error(parsed.error);

  for (const key of PUBLIC_SETTING_KEYS) {
    const val = parsed.value[key] ?? "";
    await sql`
      insert into site_setting (key, value, updated_by, updated_at)
      values (${key}, ${val}, ${actorUserId}, now())
      on conflict (key) do update set
        value = ${val},
        updated_by = ${actorUserId},
        updated_at = now()
    `;
  }
  await recordAudit(sql, actorUserId, "settings.update", "site_setting", null);
  return { ok: true };
}
