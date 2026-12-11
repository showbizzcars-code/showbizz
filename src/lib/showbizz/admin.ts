import { createServerFn } from "@tanstack/react-start";
import { authMiddleware } from "../auth/middleware.ts";
import { isStaffRole, can, type StaffRole, type StaffAction } from "./access.ts";
import { formatInrDailyRate, paiseToRupeesInput } from "./money.ts";

async function sqlClient() {
  const { getSql } = await import("../db.ts");
  return getSql();
}

async function requireStaffRole(userId: string): Promise<StaffRole> {
  const sql = await sqlClient();
  const staff = await sql<{ role: string }>`
    select role from staff_member where user_id = ${userId} limit 1
  `;
  const rawRole = staff[0]?.role;
  const role = isStaffRole(rawRole) ? rawRole : null;
  if (!role) {
    throw new Error("Forbidden: Account does not have staff privileges.");
  }
  return role;
}

async function requirePermission(userId: string, action: StaffAction): Promise<StaffRole> {
  const role = await requireStaffRole(userId);
  if (!can(role, action)) {
    throw new Error(`Forbidden: Role '${role}' lacks permission for '${action}'.`);
  }
  return role;
}

// --- VEHICLES ---

export const adminListVehicles = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    await requirePermission(context.userId, "vehicle.write");
    const sql = await sqlClient();
    const rows = await sql<Record<string, unknown>>`
      select v.*,
             (select storage_key from vehicle_image where vehicle_id = v.id order by sort_order asc, created_at asc limit 1) as cover_image_key,
             (select count(*) from vehicle_image where vehicle_id = v.id) as image_count
      from vehicle v
      order by v.updated_at desc
    `;
    const { publicImageUrl } = await import("./server-env.server.ts");
    return rows.map((r) => {
      const rateMinor = r.daily_rate_minor != null ? Number(r.daily_rate_minor) : null;
      return {
        id: String(r.id),
        slug: String(r.slug),
        title: String(r.title),
        manufacturer: r.manufacturer ? String(r.manufacturer) : null,
        model: r.model ? String(r.model) : null,
        summary: String(r.summary ?? ""),
        category: r.category ? String(r.category) : null,
        seats: r.seats != null ? Number(r.seats) : null,
        model_year: r.model_year != null ? Number(r.model_year) : null,
        transmission: r.transmission ? String(r.transmission) : null,
        fuel: r.fuel ? String(r.fuel) : null,
        daily_rate_minor: rateMinor,
        daily_rate_inr: paiseToRupeesInput(rateMinor),
        daily_rate_label: formatInrDailyRate(rateMinor),
        currency_code: r.currency_code ? String(r.currency_code) : "INR",
        availability: String(r.availability ?? "unavailable"),
        availability_note: String(r.availability_note ?? ""),
        status: String(r.status ?? "draft"),
        image_count: Number(r.image_count ?? 0),
        cover_image_url: r.cover_image_key ? publicImageUrl(String(r.cover_image_key)) : null,
      };
    });
  });

export const adminGetVehicle = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .validator((id: unknown) => String(id))
  .handler(async ({ context, data: id }) => {
    await requirePermission(context.userId, "vehicle.write");
    const sql = await sqlClient();
    const vehicleRows = await sql<Record<string, unknown>>`
      select * from vehicle where id = ${id} limit 1
    `;
    const vehicle = vehicleRows[0];
    if (!vehicle) return null;

    const images = await sql<Record<string, unknown>>`
      select * from vehicle_image where vehicle_id = ${id} order by sort_order asc, created_at asc
    `;
    const { publicImageUrl } = await import("./server-env.server.ts");
    const rateMinor = vehicle.daily_rate_minor != null ? Number(vehicle.daily_rate_minor) : null;

    return {
      vehicle: {
        id: String(vehicle.id),
        slug: String(vehicle.slug),
        title: String(vehicle.title),
        manufacturer: vehicle.manufacturer ? String(vehicle.manufacturer) : "",
        model: vehicle.model ? String(vehicle.model) : "",
        summary: String(vehicle.summary ?? ""),
        description: String(vehicle.description ?? ""),
        category: vehicle.category ? String(vehicle.category) : "",
        seats: vehicle.seats != null ? Number(vehicle.seats) : null,
        model_year: vehicle.model_year != null ? Number(vehicle.model_year) : null,
        transmission: vehicle.transmission ? String(vehicle.transmission) : "",
        fuel: vehicle.fuel ? String(vehicle.fuel) : "",
        daily_rate_minor: rateMinor,
        daily_rate_inr: paiseToRupeesInput(rateMinor),
        currency_code: vehicle.currency_code ? String(vehicle.currency_code) : "INR",
        availability: String(vehicle.availability ?? "unavailable"),
        availability_note: String(vehicle.availability_note ?? ""),
        status: String(vehicle.status ?? "draft"),
      },
      images: images.map((img) => ({
        id: String(img.id),
        vehicle_id: String(img.vehicle_id),
        storage_key: String(img.storage_key),
        alt: String(img.alt ?? ""),
        sort_order: Number(img.sort_order ?? 0),
        url: publicImageUrl(String(img.storage_key)),
      })),
    };
  });

export const adminSaveVehicle = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown) => input)
  .handler(async ({ context, data }) => {
    await requirePermission(context.userId, "vehicle.write");
    const sql = await sqlClient();
    const { saveVehicleInDb } = await import("./admin.server.ts");
    return saveVehicleInDb(sql, context.userId, data);
  });

export const adminPublishVehicle = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((id: unknown) => String(id))
  .handler(async ({ context, data: id }) => {
    await requirePermission(context.userId, "vehicle.write");
    const sql = await sqlClient();
    const { recordAudit } = await import("./admin.server.ts");
    await sql.transaction(async (tx) => {
      const rows = await tx<{ id: string }>`update vehicle set status = 'published', published_at = coalesce(published_at, now()), updated_at = now(), updated_by = ${context.userId} where id = ${id} returning id`;
      if (!rows[0]) throw new Error("Vehicle not found.");
      await recordAudit(tx, context.userId, "vehicle.publish", "vehicle", id);
    });
    return { ok: true as const };
  });

export const adminDeleteVehicle = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((id: unknown) => String(id))
  .handler(async ({ context, data: id }) => {
    await requirePermission(context.userId, "vehicle.write");
    const sql = await sqlClient();
    const { deleteImageFromStorage, recordPendingStorageCleanup } = await import("./storage.server.ts");
    const { recordAudit } = await import("./admin.server.ts");

    let keysToDelete: string[] = [];

    await sql.transaction(async (tx) => {
      const vehicleRow = await tx<{ id: string }>`
        select id from vehicle where id = ${id} for update
      `;
      if (!vehicleRow[0]) return;

      const imageRows = await tx<{ id: string; storage_key: string }>`
        select id, storage_key from vehicle_image where vehicle_id = ${id}
      `;

      keysToDelete = imageRows.map((img) => img.storage_key);

      await tx`delete from vehicle where id = ${id}`;
    });

    for (const key of keysToDelete) {
      try {
        await deleteImageFromStorage(key);
      } catch (storageErr: unknown) {
        const msg = storageErr instanceof Error ? storageErr.message : String(storageErr);
        await recordPendingStorageCleanup(key, `Vehicle delete post-commit storage error: ${msg}`);
      }
    }

    await recordAudit(sql, context.userId, "vehicle.delete", "vehicle", id);
    return { ok: true };
  });

// --- VEHICLE IMAGES ---

/** Issue a short-lived upload token scoped to one staff-selected vehicle photo. */
export const adminPrepareOriginalVehiclePhoto = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: { vehicleId: string; contentType: string; byteSize: number }) => input)
  .handler(async ({ context, data }) => {
    await requirePermission(context.userId, "vehicle.write");
    const { prepareOriginalVehiclePhoto } = await import("./original-photo.server.ts");
    return prepareOriginalVehiclePhoto(await sqlClient(), context.userId, data);
  });

export const adminAttachOriginalVehiclePhoto = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: { ticket: string; url: string }) => input)
  .handler(async ({ context, data }) => {
    await requirePermission(context.userId, "vehicle.write");
    const { attachOriginalVehiclePhoto } = await import("./original-photo.server.ts");
    return attachOriginalVehiclePhoto(await sqlClient(), context.userId, data);
  });



export const adminUploadVehicleImage = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown) => input)
  .handler(async ({ context, data }) => {
    await requirePermission(context.userId, "vehicle.write");
    const sql = await sqlClient();
    const { uploadVehicleImageInDb, recordAudit } = await import("./admin.server.ts");
    const payload = (data && typeof data === "object" ? data : {}) as {
      vehicleId: string;
      fileName: string;
      contentType: string;
      base64Data: string;
      alt?: string;
    };
    const result = await uploadVehicleImageInDb(sql, payload);
    await recordAudit(sql, context.userId, "vehicle.image.upload", "vehicle_image", result.imageId);
    return result;
  });

export const adminDeleteVehicleImage = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((id: unknown) => String(id))
  .handler(async ({ context, data: id }) => {
    await requirePermission(context.userId, "vehicle.write");
    const sql = await sqlClient();
    const { deleteVehicleImageWithCleanup } = await import("./image-admin.server.ts");
    const { recordAudit } = await import("./admin.server.ts");
    await deleteVehicleImageWithCleanup(sql, id);
    await recordAudit(sql, context.userId, "vehicle.image.delete", "vehicle_image", id);
    return { ok: true };
  });

export const adminReorderVehicleImages = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: { vehicleId: string; imageIds: string[] }) => input)
  .handler(async ({ context, data }) => {
    await requirePermission(context.userId, "vehicle.write");
    const sql = await sqlClient();
    const { reorderVehicleImagesInDb } = await import("./admin.server.ts");
    await reorderVehicleImagesInDb(sql, data.vehicleId, data.imageIds);
    return { ok: true };
  });

// --- ENQUIRIES ---

export const adminListEnquiries = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .validator((input?: { category?: string }) => ({
    category: typeof input?.category === "string" ? input.category : undefined,
  }))
  .handler(async ({ context, data }) => {
    await requirePermission(context.userId, "enquiry.read");
    const sql = await sqlClient();
    const { listEnquiriesInDb } = await import("./admin.server.ts");
    const { publicImageUrl } = await import("./server-env.server.ts");
    return listEnquiriesInDb(sql, publicImageUrl, data?.category);
  });

export const adminUpdateEnquiryStatus = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: { id: string; status: string }) => input)
  .handler(async ({ context, data }) => {
    await requirePermission(context.userId, "enquiry.update");
    const sql = await sqlClient();
    const { recordAudit } = await import("./admin.server.ts");
    if (!data?.id) throw new Error("Enquiry ID is required.");
    if (!["new", "in_progress", "closed"].includes(data.status)) {
      throw new Error("Invalid enquiry status.");
    }
    const updated = await sql<{ id: string }>`
      update enquiry
      set status = ${data.status}, handled_by = ${context.userId}, updated_at = now()
      where id = ${data.id}
      returning id
    `;
    if (!updated[0]) throw new Error("Enquiry not found.");
    await recordAudit(sql, context.userId, `enquiry.status.${data.status}`, "enquiry", data.id);
    return { ok: true };
  });

// --- BLOG POSTS ---

export const adminListPosts = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    await requirePermission(context.userId, "content.write");
    const sql = await sqlClient();
    const rows = await sql<Record<string, unknown>>`
      select * from blog_post order by updated_at desc
    `;
    return rows.map((r) => ({
      id: String(r.id),
      slug: String(r.slug),
      title: String(r.title),
      excerpt: String(r.excerpt ?? ""),
      body_markdown: String(r.body_markdown ?? ""),
      status: String(r.status),
      meta_title: r.meta_title ? String(r.meta_title) : null,
      meta_description: r.meta_description ? String(r.meta_description) : null,
    }));
  });

export const adminSavePost = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown) => input)
  .handler(async ({ context, data }) => {
    await requirePermission(context.userId, "content.write");
    const sql = await sqlClient();
    const { savePostInDb } = await import("./admin.server.ts");
    return savePostInDb(sql, context.userId, data);
  });

export const adminDeletePost = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((id: unknown) => String(id))
  .handler(async ({ context, data: id }) => {
    await requirePermission(context.userId, "content.write");
    const sql = await sqlClient();
    const { recordAudit } = await import("./admin.server.ts");
    await sql`delete from blog_post where id = ${id}`;
    await recordAudit(sql, context.userId, "post.delete", "blog_post", id);
    return { ok: true };
  });

// --- FAQS ---

export const adminListFaqs = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    await requirePermission(context.userId, "content.write");
    const sql = await sqlClient();
    const rows = await sql<Record<string, unknown>>`
      select * from faq order by sort_order asc, created_at desc
    `;
    return rows.map((r) => ({
      id: String(r.id),
      question: String(r.question),
      answer: String(r.answer),
      sort_order: Number(r.sort_order ?? 0),
      status: String(r.status),
    }));
  });

export const adminSaveFaq = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown) => input)
  .handler(async ({ context, data }) => {
    await requirePermission(context.userId, "content.write");
    const sql = await sqlClient();
    const payload = (data && typeof data === "object" ? data : {}) as Record<string, unknown>;

    const id = payload.id ? String(payload.id).trim() : crypto.randomUUID();
    const question = String(payload.question || "").trim();
    const answer = String(payload.answer || "").trim();
    const rawSortOrder = payload.sortOrder !== undefined && payload.sortOrder !== "" ? Number(payload.sortOrder) : null;
    const status = payload.status === "published" ? "published" : "draft";

    if (question.length < 5 || question.length > 200) throw new Error("Question must be 5 to 200 characters.");
    if (answer.length < 5 || answer.length > 4000) throw new Error("Answer must be 5 to 4000 characters.");
    if (rawSortOrder !== null && !Number.isInteger(rawSortOrder)) {
      throw new Error("Sort order must be a whole number.");
    }

    if (payload.id) {
      const sortOrder = rawSortOrder ?? 0;
      const updated = await sql<{ id: string }>`
        update faq set
          question = ${question},
          answer = ${answer},
          sort_order = ${sortOrder},
          status = ${status},
          updated_by = ${context.userId},
          updated_at = now()
        where id = ${id}
        returning id
      `;
      if (!updated[0]) throw new Error("FAQ not found.");
    } else {
      let sortOrder = rawSortOrder;
      if (sortOrder === null) {
        const maxRow = await sql<{ next_order: number }>`
          select coalesce(max(sort_order), -1) + 1 as next_order from faq
        `;
        sortOrder = Number(maxRow[0]?.next_order ?? 0);
      }
      await sql`
        insert into faq (
          id, question, answer, sort_order, status, created_by, updated_by
        ) values (
          ${id}, ${question}, ${answer}, ${sortOrder}, ${status}, ${context.userId}, ${context.userId}
        )
      `;
    }

    return { ok: true, id };
  });

export const adminReorderFaqs = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: { faqIds: string[] }) => input)
  .handler(async ({ context, data }) => {
    await requirePermission(context.userId, "content.write");
    const sql = await sqlClient();
    const ids = data.faqIds ?? [];
    const uniqueIds = Array.from(new Set(ids));
    if (uniqueIds.length !== ids.length) throw new Error("Duplicate FAQ IDs provided.");

    await sql.transaction(async (tx) => {
      const existing = await tx<{ id: string }>`select id from faq`;
      if (existing.length !== ids.length) {
        throw new Error("FAQ list is out of date. Refresh and try again.");
      }
      const existingSet = new Set(existing.map((r) => r.id));
      if (!ids.every((id) => existingSet.has(id))) {
        throw new Error("One or more FAQ IDs do not exist.");
      }
      for (let i = 0; i < ids.length; i++) {
        await tx`update faq set sort_order = ${i}, updated_at = now() where id = ${ids[i]}`;
      }
    });
    return { ok: true };
  });

export const adminDeleteFaq = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((id: unknown) => String(id))
  .handler(async ({ context, data: id }) => {
    await requirePermission(context.userId, "content.write");
    const sql = await sqlClient();
    await sql`delete from faq where id = ${id}`;
    return { ok: true };
  });

// --- TESTIMONIALS ---

export const adminListTestimonials = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    await requirePermission(context.userId, "content.write");
    const sql = await sqlClient();
    const rows = await sql<Record<string, unknown>>`
      select * from testimonial order by sort_order asc, created_at desc
    `;
    return rows.map((r) => ({
      id: String(r.id),
      author_name: String(r.author_name),
      quote: String(r.quote),
      attribution: r.attribution ? String(r.attribution) : null,
      sort_order: Number(r.sort_order ?? 0),
      status: String(r.status),
    }));
  });

export const adminSaveTestimonial = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown) => input)
  .handler(async ({ context, data }) => {
    await requirePermission(context.userId, "content.write");
    const sql = await sqlClient();
    const payload = (data && typeof data === "object" ? data : {}) as Record<string, unknown>;

    const id = payload.id ? String(payload.id).trim() : crypto.randomUUID();
    const authorName = String(payload.authorName || "").trim();
    const quote = String(payload.quote || "").trim();
    const attribution = payload.attribution ? String(payload.attribution).trim() : null;
    const rawSortOrder = payload.sortOrder !== undefined && payload.sortOrder !== "" ? Number(payload.sortOrder) : null;
    const status = payload.status === "published" ? "published" : "draft";

    if (authorName.length < 2 || authorName.length > 80) throw new Error("Author name must be 2 to 80 characters.");
    if (quote.length < 10 || quote.length > 600) throw new Error("Quote must be 10 to 600 characters.");
    if (attribution && attribution.length > 80) throw new Error("Attribution must be 80 characters or fewer.");
    if (rawSortOrder !== null && !Number.isInteger(rawSortOrder)) {
      throw new Error("Sort order must be a whole number.");
    }

    if (payload.id) {
      const sortOrder = rawSortOrder ?? 0;
      const updated = await sql<{ id: string }>`
        update testimonial set
          author_name = ${authorName},
          quote = ${quote},
          attribution = ${attribution},
          sort_order = ${sortOrder},
          status = ${status},
          updated_by = ${context.userId},
          updated_at = now()
        where id = ${id}
        returning id
      `;
      if (!updated[0]) throw new Error("Testimonial not found.");
    } else {
      let sortOrder = rawSortOrder;
      if (sortOrder === null) {
        const maxRow = await sql<{ next_order: number }>`
          select coalesce(max(sort_order), -1) + 1 as next_order from testimonial
        `;
        sortOrder = Number(maxRow[0]?.next_order ?? 0);
      }
      await sql`
        insert into testimonial (
          id, author_name, quote, attribution, sort_order, status, created_by, updated_by
        ) values (
          ${id}, ${authorName}, ${quote}, ${attribution}, ${sortOrder}, ${status}, ${context.userId}, ${context.userId}
        )
      `;
    }

    return { ok: true, id };
  });

export const adminReorderTestimonials = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: { testimonialIds: string[] }) => input)
  .handler(async ({ context, data }) => {
    await requirePermission(context.userId, "content.write");
    const sql = await sqlClient();
    const ids = data.testimonialIds ?? [];
    const uniqueIds = Array.from(new Set(ids));
    if (uniqueIds.length !== ids.length) throw new Error("Duplicate testimonial IDs provided.");

    await sql.transaction(async (tx) => {
      const existing = await tx<{ id: string }>`select id from testimonial`;
      if (existing.length !== ids.length) {
        throw new Error("Testimonial list is out of date. Refresh and try again.");
      }
      const existingSet = new Set(existing.map((r) => r.id));
      if (!ids.every((id) => existingSet.has(id))) {
        throw new Error("One or more testimonial IDs do not exist.");
      }
      for (let i = 0; i < ids.length; i++) {
        await tx`update testimonial set sort_order = ${i}, updated_at = now() where id = ${ids[i]}`;
      }
    });
    return { ok: true };
  });

export const adminDeleteTestimonial = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((id: unknown) => String(id))
  .handler(async ({ context, data: id }) => {
    await requirePermission(context.userId, "content.write");
    const sql = await sqlClient();
    await sql`delete from testimonial where id = ${id}`;
    return { ok: true };
  });

// --- SETTINGS ---

export const adminGetSettings = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    await requireStaffRole(context.userId);
    const sql = await sqlClient();
    const rows = await sql<{ key: string; value: string }>`
      select key, value from site_setting
    `;
    const settings: Record<string, string> = {};
    for (const r of rows) settings[r.key] = r.value;
    return settings;
  });

export const adminSaveSettings = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((settings: Record<string, string>) => settings)
  .handler(async ({ context, data }) => {
    await requirePermission(context.userId, "settings.write");
    const sql = await sqlClient();
    const { saveSettingsInDb } = await import("./admin.server.ts");
    return saveSettingsInDb(sql, context.userId, data);
  });
