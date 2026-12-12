import { createServerFn } from "@tanstack/react-start";
import { authMiddleware } from "@/lib/auth/middleware";
import {
  EMPTY_SETTINGS,
  publicSettingsFromRows,
  type PublicSettings,
} from "./settings.ts";
import {
  PUBLIC_FAQ_SQL,
  PUBLIC_POST_BY_SLUG_SQL,
  PUBLIC_POST_LIST_SQL,
  PUBLIC_SETTINGS_SQL,
  PUBLIC_SITEMAP_POSTS_SQL,
  PUBLIC_SITEMAP_VEHICLES_SQL,
  PUBLIC_TESTIMONIAL_SQL,
  PUBLIC_VEHICLE_BY_SLUG_SQL,
  PUBLIC_VEHICLE_IMAGES_SQL,
  PUBLIC_VEHICLE_LIST_SQL,
} from "./sql.ts";
import { isStaffRole, type StaffRole } from "./access.ts";
import { parseSlug } from "./validate.ts";

export type Availability = "available" | "unavailable" | "on_request";

export type PublicVehicleCard = {
  slug: string;
  title: string;
  manufacturer: string | null;
  model: string | null;
  summary: string;
  category: string | null;
  seats: number | null;
  modelYear: number | null;
  transmission: "automatic" | "manual" | null;
  fuel: string | null;
  availability: Availability;
  availabilityNote: string | null;
  dailyRateLabel: string | null;
  price: { currency: string; amount: string } | null;
  coverImageUrl: string | null;
  coverImageAlt: string | null;
};

export type PublicVehicleImage = {
  alt: string;
  url: string | null;
  sortOrder: number;
};

export type PublicVehicleDetail = PublicVehicleCard & {
  description: string;
  images: PublicVehicleImage[];
};

export type PublicFaq = { question: string; answer: string };
export type PublicTestimonial = {
  authorName: string;
  quote: string;
  attribution: string | null;
};
export type PublicPostCard = {
  slug: string;
  title: string;
  excerpt: string;
  publishedOn: string | null;
};
export type PublicPostDetail = PublicPostCard & {
  body: string;
  metaTitle: string | null;
  metaDescription: string | null;
};

export type EnquiryResult = { ok: true; id: string } | { ok: false; error: string };

export type AdminOverview = {
  userId: string;
  role: StaffRole | null;
  database: "preview" | "hosted";
  counts: {
    vehicles: number;
    publishedVehicles: number;
    newEnquiries: number;
    posts: number;
    faqs: number;
    testimonials: number;
  } | null;
};

function text(value: unknown): string {
  return value == null ? "" : String(value);
}

function textOrNull(value: unknown): string | null {
  const next = text(value).trim();
  return next ? next : null;
}

function intOrNull(value: unknown): number | null {
  if (value == null || value === "") return null;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? Math.trunc(n) : null;
}

function day(value: unknown): string | null {
  if (value == null || value === "") return null;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  const match = String(value).match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : null;
}

function availabilityOf(value: unknown): Availability {
  if (value === "available" || value === "unavailable" || value === "on_request") return value;
  return "unavailable";
}

function transmissionOf(value: unknown): "automatic" | "manual" | null {
  if (value === "automatic" || value === "manual") return value;
  return null;
}

function cardFromRow(
  row: Record<string, unknown>,
  resolveImageUrl?: (key: string) => string | null,
): PublicVehicleCard {
  const note = text(row.availability_note).trim();
  const coverKey = textOrNull(row.cover_image_key);
  const coverImageUrl = coverKey && resolveImageUrl ? resolveImageUrl(coverKey) : null;
  return {
    slug: text(row.slug),
    title: text(row.title),
    manufacturer: textOrNull(row.manufacturer),
    model: textOrNull(row.model),
    summary: text(row.summary),
    category: textOrNull(row.category),
    seats: intOrNull(row.seats),
    modelYear: intOrNull(row.model_year),
    transmission: transmissionOf(row.transmission),
    fuel: textOrNull(row.fuel),
    availability: availabilityOf(row.availability),
    availabilityNote: note || null,
    dailyRateLabel: null,
    price: null,
    coverImageUrl,
    coverImageAlt: coverImageUrl ? textOrNull(row.cover_image_alt) || text(row.title) : null,
  };
}

async function sqlClient() {
  const { getSql } = await import("@/lib/db");
  return getSql();
}

async function readSettings(): Promise<PublicSettings> {
  const sql = await sqlClient();
  const rows = await sql.query<{ key: string; value: string }>(PUBLIC_SETTINGS_SQL);
  return publicSettingsFromRows(rows);
}

async function requestOrigin(): Promise<string | null> {
  try {
    const { getRequest } = await import("@tanstack/react-start/server");
    const request = getRequest();
    if (!request) return null;
    return new URL(request.url).origin;
  } catch {
    return null;
  }
}

export const getHomeSnapshot = createServerFn({ method: "GET" }).handler(async () => {
  const sql = await sqlClient();
  const { publicImageUrl } = await import("./server-env.server.ts");
  const vehicles = await sql.query<Record<string, unknown>>(PUBLIC_VEHICLE_LIST_SQL);
  const testimonials = await sql.query<Record<string, unknown>>(PUBLIC_TESTIMONIAL_SQL);
  const faqs = await sql.query<Record<string, unknown>>(PUBLIC_FAQ_SQL);
  const settings = await readSettings();
  return {
    origin: await requestOrigin(),
    settings,
    vehicles: vehicles.slice(0, 6).map((row) => cardFromRow(row, publicImageUrl)),
    vehicleCount: vehicles.length,
    testimonials: testimonials.slice(0, 3).map(testimonialFromRow),
    faqs: faqs.slice(0, 4).map(faqFromRow),
  };
});

export const listPublishedVehicles = createServerFn({ method: "GET" }).handler(async () => {
  const sql = await sqlClient();
  const { publicImageUrl } = await import("./server-env.server.ts");
  const rows = await sql.query<Record<string, unknown>>(PUBLIC_VEHICLE_LIST_SQL);
  const settings = await readSettings();
  return {
    origin: await requestOrigin(),
    settings,
    vehicles: rows.map((row) => cardFromRow(row, publicImageUrl)),
  };
});

export const getPublishedVehicle = createServerFn({ method: "GET" })
  .validator((slug: unknown) => {
    const parsed = parseSlug(slug);
    if (!parsed) throw new Error("That vehicle link is not valid.");
    return parsed;
  })
  .handler(async ({ data: slug }) => {
    const sql = await sqlClient();
    const rows = await sql.query<Record<string, unknown>>(PUBLIC_VEHICLE_BY_SLUG_SQL, [slug]);
    const row = rows[0];
    if (!row) return null;
    const { publicImageUrl } = await import("./server-env.server.ts");
    const images = await sql.query<Record<string, unknown>>(PUBLIC_VEHICLE_IMAGES_SQL, [row.id]);
    const resolvedImages: PublicVehicleImage[] = images.map((image) => ({
      alt: text(image.alt),
      url: publicImageUrl(text(image.storage_key)),
      sortOrder: intOrNull(image.sort_order) ?? 0,
    }));
    const firstWithUrl = resolvedImages.find((img) => Boolean(img.url));
    const detail: PublicVehicleDetail = {
      ...cardFromRow(row, publicImageUrl),
      coverImageUrl: firstWithUrl?.url ?? null,
      coverImageAlt: firstWithUrl?.alt ?? null,
      description: text(row.description),
      images: resolvedImages,
    };
    return {
      origin: await requestOrigin(),
      settings: await readSettings(),
      vehicle: detail,
    };
  });

function faqFromRow(row: Record<string, unknown>): PublicFaq {
  return { question: text(row.question), answer: text(row.answer) };
}

function testimonialFromRow(row: Record<string, unknown>): PublicTestimonial {
  return {
    authorName: text(row.author_name),
    quote: text(row.quote),
    attribution: textOrNull(row.attribution),
  };
}

export const listPublishedFaqs = createServerFn({ method: "GET" }).handler(async () => {
  const sql = await sqlClient();
  const rows = await sql.query<Record<string, unknown>>(PUBLIC_FAQ_SQL);
  return { origin: await requestOrigin(), settings: await readSettings(), faqs: rows.map(faqFromRow) };
});

export const listPublishedTestimonials = createServerFn({ method: "GET" }).handler(async () => {
  const sql = await sqlClient();
  const rows = await sql.query<Record<string, unknown>>(PUBLIC_TESTIMONIAL_SQL);
  return {
    origin: await requestOrigin(),
    settings: await readSettings(),
    testimonials: rows.map(testimonialFromRow),
  };
});

function postCard(row: Record<string, unknown>): PublicPostCard {
  return {
    slug: text(row.slug),
    title: text(row.title),
    excerpt: text(row.excerpt),
    publishedOn: day(row.published_at),
  };
}

export const listPublishedPosts = createServerFn({ method: "GET" }).handler(async () => {
  const sql = await sqlClient();
  const rows = await sql.query<Record<string, unknown>>(PUBLIC_POST_LIST_SQL);
  return { origin: await requestOrigin(), settings: await readSettings(), posts: rows.map(postCard) };
});

export const getPublishedPost = createServerFn({ method: "GET" })
  .validator((slug: unknown) => {
    const parsed = parseSlug(slug);
    if (!parsed) throw new Error("That post link is not valid.");
    return parsed;
  })
  .handler(async ({ data: slug }) => {
    const sql = await sqlClient();
    const rows = await sql.query<Record<string, unknown>>(PUBLIC_POST_BY_SLUG_SQL, [slug]);
    const row = rows[0];
    if (!row) return null;
    const detail: PublicPostDetail = {
      ...postCard(row),
      body: text(row.body_markdown),
      metaTitle: textOrNull(row.meta_title),
      metaDescription: textOrNull(row.meta_description),
    };
    return { origin: await requestOrigin(), settings: await readSettings(), post: detail };
  });

export const getContactPage = createServerFn({ method: "GET" }).handler(async () => {
  return { origin: await requestOrigin(), settings: await readSettings() };
});

export const getCollaboratePage = createServerFn({ method: "GET" }).handler(async () => {
  return { origin: await requestOrigin(), settings: await readSettings() };
});

export const getHostMyCarPage = createServerFn({ method: "GET" }).handler(async () => {
  return { origin: await requestOrigin(), settings: await readSettings() };
});

async function clientIpHash(): Promise<string | null> {
  try {
    const { getRequest } = await import("@tanstack/react-start/server");
    const request = getRequest();
    const forwarded = request?.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    const ip = forwarded || request?.headers.get("x-real-ip")?.trim() || "";
    if (!ip) return null;
    const { createHash } = await import("node:crypto");
    return createHash("sha256").update(ip).digest("hex");
  } catch {
    return null;
  }
}

export const submitEnquiry = createServerFn({ method: "POST" })
  .validator((input: unknown) => input)
  .handler(async ({ data }): Promise<EnquiryResult> => {
    const { assertSameSiteRequest } = await import("@/lib/auth/isolation.server");
    assertSameSiteRequest();

    const ipHash = await clientIpHash();
    const sql = await sqlClient();
    const { createEnquiryInDb } = await import("./admin.server.ts");
    const result = await createEnquiryInDb(sql, data, ipHash);
    if (result.ok) {
      const { logInfo } = await import("./log.server.ts");
      logInfo("enquiry.created", { id: result.id });
    }
    return result;
  });

export const submitPartnershipEnquiry = createServerFn({ method: "POST" })
  .validator((input: unknown) => input)
  .handler(async ({ data }): Promise<EnquiryResult> => {
    const { assertSameSiteRequest } = await import("@/lib/auth/isolation.server");
    assertSameSiteRequest();

    const ipHash = await clientIpHash();
    const sql = await sqlClient();
    const { createPartnershipEnquiryInDb } = await import("./admin.server.ts");
    const result = await createPartnershipEnquiryInDb(sql, data, ipHash);
    if (result.ok) {
      const { logInfo } = await import("./log.server.ts");
      logInfo("enquiry.partnership.created", { id: result.id, category: result.category });
      return { ok: true, id: result.id };
    }
    return result;
  });

export type UploadedHostCarPhoto = {
  storageKey: string;
  publicUrl: string | null;
  fileName: string;
  contentType: "image/jpeg" | "image/png" | "image/webp";
  byteSize: number;
};

export type UploadHostCarPhotoResult =
  | { ok: true; photo: UploadedHostCarPhoto }
  | { ok: false; error: string };

export const prepareHostCarDirectPhoto = createServerFn({ method: "POST" })
  .validator((input: { fileName: string; contentType: string; byteSize: number }) => input)
  .handler(async ({ data }) => {
    const { assertSameSiteRequest } = await import("@/lib/auth/isolation.server");
    assertSameSiteRequest();
    const ipHash = await clientIpHash();
    const { authorizeHostCarPhoto } = await import("./host-photo-direct.server.ts");
    return authorizeHostCarPhoto(data, ipHash);
  });

export const verifyHostCarDirectPhoto = createServerFn({ method: "POST" })
  .validator((input: { ticket: string; url: string }) => input)
  .handler(async ({ data }) => {
    const { assertSameSiteRequest } = await import("@/lib/auth/isolation.server");
    assertSameSiteRequest();
    const ipHash = await clientIpHash();
    const { confirmHostCarPhoto } = await import("./host-photo-direct.server.ts");
    return confirmHostCarPhoto(data, ipHash);
  });

export const uploadHostCarPhoto = createServerFn({ method: "POST" })
  .validator((input: unknown) => input)
  .handler(async ({ data }): Promise<UploadHostCarPhotoResult> => {
    const { assertSameSiteRequest } = await import("@/lib/auth/isolation.server");
    assertSameSiteRequest();

    try {
      const payload = (data && typeof data === "object" ? data : {}) as Record<string, unknown>;
      const fileName = String(payload.fileName ?? "car-photo.jpg").trim().slice(0, 180) || "car-photo.jpg";
      const contentType = String(payload.contentType ?? "").trim();
      const base64Data = String(payload.base64Data ?? "").trim();

      if (contentType !== "image/jpeg" && contentType !== "image/png" && contentType !== "image/webp") {
        return { ok: false, error: "Only JPEG, PNG, and WebP images are allowed." };
      }
      if (!base64Data) {
        return { ok: false, error: "Photo payload is empty." };
      }

      const buffer = Buffer.from(base64Data, "base64");
      const byteSize = buffer.byteLength;
      const { uploadImageToStorage } = await import("./storage.server.ts");
      const stored = await uploadImageToStorage(
        {
          fileName,
          contentType,
          byteSize,
          buffer,
        },
        { folderPrefix: "host-cars" },
      );

      return {
        ok: true,
        photo: {
          storageKey: stored.storageKey,
          publicUrl: stored.publicUrl,
          fileName,
          contentType,
          byteSize: stored.byteSize,
        },
      };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : "Could not upload photo.",
      };
    }
  });

export const discardHostCarPhotos = createServerFn({ method: "POST" })
  .validator((input: { storageKeys: string[] }) => ({
    storageKeys: Array.isArray(input?.storageKeys) ? input.storageKeys.map((k) => String(k)) : [],
  }))
  .handler(async ({ data }) => {
    const { assertSameSiteRequest } = await import("@/lib/auth/isolation.server");
    assertSameSiteRequest();

    const { discardHostCarPhotosInStorage } = await import("./admin.server.ts");
    const result = await discardHostCarPhotosInStorage(data.storageKeys);
    return { ok: true, ...result };
  });

export const submitHostCarEnquiry = createServerFn({ method: "POST" })
  .validator((input: unknown) => input)
  .handler(async ({ data }): Promise<EnquiryResult> => {
    const { assertSameSiteRequest } = await import("@/lib/auth/isolation.server");
    assertSameSiteRequest();

    const ipHash = await clientIpHash();
    const sql = await sqlClient();
    const { createHostCarEnquiryInDb } = await import("./admin.server.ts");
    let result: Awaited<ReturnType<typeof createHostCarEnquiryInDb>>;
    try {
      result = await createHostCarEnquiryInDb(sql, data, ipHash);
    } catch (err) {
      const code = (err as { code?: string })?.code;
      console.error("[host-car] Submission failed", { code: typeof code === "string" ? code : "unknown" });
      return { ok: false, error: "We could not save this submission. Please try again or contact the team. Your selected photos will remain available." };
    }
    if (result.ok) {
      const { logInfo } = await import("./log.server.ts");
      logInfo("enquiry.host_car.created", { id: result.id, photoCount: result.photoCount });
      return { ok: true, id: result.id };
    }
    return result;
  });

export const getAdminOverview = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }): Promise<AdminOverview> => {
    const sql = await sqlClient();
    const { dbSource } = await import("@/lib/db");
    const staff = await sql<{ role: string }>`
      select role from staff_member where user_id = ${context.userId} limit 1
    `;
    const rawRole = staff[0]?.role;
    const role = isStaffRole(rawRole) ? rawRole : null;
    if (!role) {
      return {
        userId: context.userId,
        role: null,
        database: dbSource === "neon" ? "hosted" : "preview",
        counts: null,
      };
    }
    const counts = await sql<{
      vehicles: number;
      published_vehicles: number;
      new_enquiries: number;
      posts: number;
      faqs: number;
      testimonials: number;
    }>`
      select
        (select count(*) from vehicle) as vehicles,
        (select count(*) from vehicle where status = 'published') as published_vehicles,
        (select count(*) from enquiry where status = 'new') as new_enquiries,
        (select count(*) from blog_post) as posts,
        (select count(*) from faq) as faqs,
        (select count(*) from testimonial) as testimonials
    `;
    const row = counts[0];
    return {
      userId: context.userId,
      role,
      database: dbSource === "neon" ? "hosted" : "preview",
      counts: {
        vehicles: Number(row?.vehicles ?? 0),
        publishedVehicles: Number(row?.published_vehicles ?? 0),
        newEnquiries: Number(row?.new_enquiries ?? 0),
        posts: Number(row?.posts ?? 0),
        faqs: Number(row?.faqs ?? 0),
        testimonials: Number(row?.testimonials ?? 0),
      },
    };
  });

export async function sitemapEntries(): Promise<{ loc: string; lastmod: string | null }[]> {
  const sql = await sqlClient();
  const vehicles = await sql.query<{ slug: string; updated_at: unknown }>(PUBLIC_SITEMAP_VEHICLES_SQL);
  const posts = await sql.query<{ slug: string; updated_at: unknown }>(PUBLIC_SITEMAP_POSTS_SQL);
  const staticPaths = ["/", "/vehicles", "/host-my-car", "/collaborate", "/blog", "/faq", "/testimonials", "/contact"];
  return [
    ...staticPaths.map((loc) => ({ loc, lastmod: null })),
    ...vehicles.map((row) => ({ loc: `/vehicles/${row.slug}`, lastmod: day(row.updated_at) })),
    ...posts.map((row) => ({ loc: `/blog/${row.slug}`, lastmod: day(row.updated_at) })),
  ];
}

export { EMPTY_SETTINGS };
