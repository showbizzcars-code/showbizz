import { z } from "zod";
import { rupeesToPaise } from "./money.ts";
import { httpsUrl, mailtoHref, telHref } from "./settings.ts";

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function parseSlug(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const trimmed = input.trim();
  if (trimmed.length < 1 || trimmed.length > 80) return null;
  if (!SLUG_PATTERN.test(trimmed)) return null;
  return trimmed;
}

export function slugifyTitle(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function normalizePhone(input: string): string {
  const trimmed = input.trim();
  const plus = trimmed.startsWith("+");
  const digits = trimmed.replace(/\D/g, "");
  return plus ? `+${digits}` : digits;
}

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a real date.");

export const enquiryInputSchema = z
  .object({
    contactName: z.string().trim().min(2, "Enter your name.").max(80),
    phone: z
      .string()
      .trim()
      .transform(normalizePhone)
      .refine((phone) => /^\+?\d{8,15}$/.test(phone), "Enter a phone number of 8 to 15 digits."),
    email: z.union([z.literal(""), z.string().trim().email("Enter a valid email.").max(120)]),
    message: z.string().trim().min(10, "Add a short message.").max(2000),
    startOn: z.union([z.literal(""), isoDate]),
    endOn: z.union([z.literal(""), isoDate]),
    vehicleSlug: z.union([z.literal(""), z.string().trim()]),
    companyWebsite: z.string().optional().default(""),
  })
  .superRefine((value, ctx) => {
    if (value.companyWebsite.trim() !== "") {
      ctx.addIssue({ code: "custom", message: "Could not send the enquiry.", path: ["companyWebsite"] });
    }
    if (value.startOn && value.endOn && value.endOn < value.startOn) {
      ctx.addIssue({
        code: "custom",
        message: "The end date must be on or after the start date.",
        path: ["endOn"],
      });
    }
    if (value.vehicleSlug && !parseSlug(value.vehicleSlug)) {
      ctx.addIssue({ code: "custom", message: "That vehicle link is not valid.", path: ["vehicleSlug"] });
    }
  });

export type EnquiryInput = z.infer<typeof enquiryInputSchema>;

export function parseEnquiry(
  input: unknown,
): { ok: true; value: EnquiryInput } | { ok: false; error: string } {
  const parsed = enquiryInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form and try again." };
  }
  return { ok: true, value: parsed.data };
}

function optionalText(value: unknown, max: number, label: string): { ok: true; value: string | null } | { ok: false; error: string } {
  if (value === null || value === undefined) return { ok: true, value: null };
  const trimmed = String(value).trim();
  if (!trimmed) return { ok: true, value: null };
  if (trimmed.length > max) return { ok: false, error: `${label} must be ${max} characters or fewer.` };
  return { ok: true, value: trimmed };
}

function optionalIntRange(
  value: unknown,
  min: number,
  max: number,
  label: string,
): { ok: true; value: number | null } | { ok: false; error: string } {
  if (value === null || value === undefined) return { ok: true, value: null };
  const raw = String(value).trim();
  if (!raw) return { ok: true, value: null };
  const n = Number(raw);
  if (!Number.isInteger(n) || n < min || n > max) {
    return { ok: false, error: `${label} must be a whole number between ${min} and ${max}.` };
  }
  return { ok: true, value: n };
}

export type ParsedVehicleInput = {
  id: string | null;
  slug: string;
  title: string;
  manufacturer: string | null;
  model: string | null;
  summary: string;
  description: string;
  category: string | null;
  seats: number | null;
  modelYear: number | null;
  transmission: "automatic" | "manual" | null;
  fuel: string | null;
  dailyRateMinor: number | null;
  currencyCode: string | null;
  availability: "available" | "unavailable" | "on_request";
  availabilityNote: string;
  status: "draft" | "published" | "archived";
};

export function parseVehicleInput(
  raw: unknown,
): { ok: true; value: ParsedVehicleInput } | { ok: false; error: string } {
  const data = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const id = data.id ? String(data.id).trim() : null;

  const title = String(data.title ?? "").trim();
  if (!title || title.length > 120) {
    return { ok: false, error: "Vehicle name must be 1 to 120 characters." };
  }

  const slug = parseSlug(data.slug);
  if (!slug) {
    return { ok: false, error: "Slug must be lowercase letters, numbers, and hyphens only (e.g. mercedes-s-class)." };
  }

  const manufacturer = optionalText(data.manufacturer, 80, "Manufacturer");
  if (!manufacturer.ok) return manufacturer;

  const model = optionalText(data.model, 80, "Model");
  if (!model.ok) return model;

  const category = optionalText(data.category, 40, "Category");
  if (!category.ok) return category;

  const fuel = optionalText(data.fuel, 40, "Fuel type");
  if (!fuel.ok) return fuel;

  const seats = optionalIntRange(data.seats, 1, 60, "Seating capacity");
  if (!seats.ok) return seats;

  const modelYear = optionalIntRange(data.modelYear, 1980, 2100, "Model year");
  if (!modelYear.ok) return modelYear;

  const rawTransmission = String(data.transmission ?? "").trim();
  let transmission: "automatic" | "manual" | null = null;
  if (rawTransmission === "automatic" || rawTransmission === "manual") {
    transmission = rawTransmission;
  } else if (rawTransmission !== "") {
    return { ok: false, error: "Transmission must be automatic, manual, or unspecified." };
  }

  // Accept dailyRateInr (preferred INR whole/decimal rupees) or fallback dailyRateMinor if passed directly
  let dailyRateMinor: number | null = null;
  if (data.dailyRateInr !== undefined) {
    const rate = rupeesToPaise(data.dailyRateInr);
    if (!rate.ok) return rate;
    dailyRateMinor = rate.minor;
  } else if (data.dailyRateMinor !== undefined && data.dailyRateMinor !== null && String(data.dailyRateMinor).trim() !== "") {
    const parsedMinor = Number(data.dailyRateMinor);
    if (!Number.isInteger(parsedMinor) || parsedMinor < 0) {
      return { ok: false, error: "Daily rate must be a valid non-negative amount." };
    }
    dailyRateMinor = parsedMinor;
  }

  const currencyCode = dailyRateMinor !== null ? "INR" : null;

  const summary = String(data.summary ?? "").trim();
  if (summary.length > 300) {
    return { ok: false, error: "Summary must be 300 characters or fewer." };
  }

  const description = String(data.description ?? "").trim();
  if (description.length > 20000) {
    return { ok: false, error: "Description must be 20,000 characters or fewer." };
  }

  const availabilityNote = String(data.availabilityNote ?? "").trim();
  if (availabilityNote.length > 300) {
    return { ok: false, error: "Availability note must be 300 characters or fewer." };
  }

  const rawAvailability = String(data.availability ?? "unavailable").trim();
  const availability =
    rawAvailability === "available" || rawAvailability === "unavailable" || rawAvailability === "on_request"
      ? rawAvailability
      : "unavailable";

  const rawStatus = String(data.status ?? "draft").trim();
  const status =
    rawStatus === "draft" || rawStatus === "published" || rawStatus === "archived"
      ? rawStatus
      : "draft";

  return {
    ok: true,
    value: {
      id,
      slug,
      title,
      manufacturer: manufacturer.value,
      model: model.value,
      summary,
      description,
      category: category.value,
      seats: seats.value,
      modelYear: modelYear.value,
      transmission,
      fuel: fuel.value,
      dailyRateMinor,
      currencyCode,
      availability,
      availabilityNote,
      status,
    },
  };
}

export type ParsedPostInput = {
  id: string | null;
  slug: string;
  title: string;
  excerpt: string;
  bodyMarkdown: string;
  metaTitle: string | null;
  metaDescription: string | null;
  status: "draft" | "published" | "archived";
};

export function parsePostInput(
  raw: unknown,
): { ok: true; value: ParsedPostInput } | { ok: false; error: string } {
  const data = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const id = data.id ? String(data.id).trim() : null;
  const slug = parseSlug(data.slug);
  if (!slug) return { ok: false, error: "Post slug must be lowercase letters, numbers, and hyphens only." };

  const title = String(data.title ?? "").trim();
  if (!title || title.length > 140) return { ok: false, error: "Title must be 1 to 140 characters." };

  const excerpt = String(data.excerpt ?? "").trim();
  if (excerpt.length > 300) return { ok: false, error: "Excerpt must be 300 characters or fewer." };

  const bodyMarkdown = String(data.bodyMarkdown ?? "").trim();
  if (bodyMarkdown.length > 100000) return { ok: false, error: "Body is too long (100,000 characters max)." };

  const metaTitle = optionalText(data.metaTitle, 70, "Meta title");
  if (!metaTitle.ok) return metaTitle;

  const metaDescription = optionalText(data.metaDescription, 160, "Meta description");
  if (!metaDescription.ok) return metaDescription;

  const rawStatus = String(data.status ?? "draft").trim();
  const status =
    rawStatus === "draft" || rawStatus === "published" || rawStatus === "archived"
      ? rawStatus
      : "draft";

  return {
    ok: true,
    value: {
      id,
      slug,
      title,
      excerpt,
      bodyMarkdown,
      metaTitle: metaTitle.value,
      metaDescription: metaDescription.value,
      status,
    },
  };
}

export function parseSettingsInput(
  raw: unknown,
): { ok: true; value: Record<string, string> } | { ok: false; error: string } {
  const data = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const out: Record<string, string> = {};

  const whatsapp = String(data.whatsapp_e164 ?? "").trim();
  if (whatsapp && !/^\+[1-9]\d{7,14}$/.test(whatsapp)) {
    return { ok: false, error: "WhatsApp number must be in E.164 format (e.g. +919876543210)." };
  }
  out.whatsapp_e164 = whatsapp;

  const publicEmail = String(data.public_email ?? "").trim();
  if (publicEmail && !mailtoHref(publicEmail)) {
    return { ok: false, error: "Public email must be a valid email address." };
  }
  out.public_email = publicEmail;

  const publicPhone = String(data.public_phone ?? "").trim();
  if (publicPhone) {
    const normalized = normalizePhone(publicPhone);
    if (!telHref(normalized)) {
      return { ok: false, error: "Public phone must have 8 to 15 digits (optional leading +)." };
    }
    out.public_phone = normalized;
  } else {
    out.public_phone = "";
  }

  const address = String(data.address ?? "").trim();
  if (address.length > 500) {
    return { ok: false, error: "Address must be 500 characters or fewer." };
  }
  out.address = address;

  for (const [key, label] of [
    ["instagram_url", "Instagram URL"],
    ["facebook_url", "Facebook URL"],
    ["x_url", "X / Twitter URL"],
    ["youtube_url", "YouTube URL"],
  ] as const) {
    const rawUrl = String(data[key] ?? "").trim();
    if (rawUrl) {
      if (rawUrl.length > 500) return { ok: false, error: `${label} must be 500 characters or fewer.` };
      if (!httpsUrl(rawUrl)) {
        return { ok: false, error: `${label} must be a valid https:// URL.` };
      }
    }
    out[key] = rawUrl;
  }

  return { ok: true, value: out };
}
