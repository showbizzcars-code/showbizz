import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { put as uploadDirect } from "@vercel/blob/client";
import { ArrowRight, CheckCircle2, ImagePlus, Trash2, Upload } from "lucide-react";
import {
  discardHostCarPhotos,
  submitHostCarEnquiry,
  prepareHostCarDirectPhoto,
  verifyHostCarDirectPhoto,
  type UploadedHostCarPhoto,
} from "@/lib/showbizz/content";

const control =
  "mt-2 w-full rounded-control border border-line bg-[#101214] px-3.5 text-sm text-ink placeholder:text-muted/60 outline-none transition-colors duration-200 focus:border-accent";

const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);
// Direct-to-Blob transfer preserves original bytes and bypasses server-function request limits.
const MAX_PHOTO_BYTES = 20 * 1024 * 1024;
const MAX_PHOTOS = 12;

type StagedPhoto = UploadedHostCarPhoto & {
  previewSrc: string;
};

function formatKilobytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function HostCarEnquiryForm({
  whatsAppHrefBuilder,
}: {
  whatsAppHrefBuilder?: (carLabel?: string) => string | null;
}) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [photos, setPhotos] = useState<StagedPhoto[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [discardingKey, setDiscardingKey] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedCar, setSubmittedCar] = useState<{ label: string; photoCount: number } | null>(null);

  async function handleFileSelect(event: ChangeEvent<HTMLInputElement>) {
    const files = event.target.files ? Array.from(event.target.files) : [];
    event.target.value = "";
    if (files.length === 0) return;

    if (photos.length + files.length > MAX_PHOTOS) {
      setError(`You can upload up to ${MAX_PHOTOS} photos per car submission.`);
      return;
    }

    setUploading(true);
    setUploadProgress(0);
    setError(null);
    const nextUploaded: StagedPhoto[] = [];

    try {
      for (const [index, file] of files.entries()) {
        if (!ALLOWED_MIME.has(file.type)) {
          throw new Error(`${file.name}: Only JPEG, PNG, and WebP images are supported.`);
        }
        if (file.size <= 0 || file.size > MAX_PHOTO_BYTES) {
          throw new Error(`${file.name}: Each photo must be 20 MB or smaller.`);
        }
        const authorization = await prepareHostCarDirectPhoto({
          data: { fileName: file.name, contentType: file.type, byteSize: file.size },
        });
        const blob = await uploadDirect(authorization.pathname, file, {
          access: "public",
          token: authorization.token,
          contentType: file.type,
          multipart: file.size > 5 * 1024 * 1024,
        });
        const uploadedPhoto = await verifyHostCarDirectPhoto({
          data: { ticket: authorization.ticket, url: blob.url },
        });
        setUploadProgress(index + 1);
        nextUploaded.push({
          ...uploadedPhoto,
          previewSrc: uploadedPhoto.publicUrl,
        });
      }
      setPhotos((prev) => [...prev, ...nextUploaded]);
    } catch (err) {
      if (nextUploaded.length > 0) {
        setPhotos((prev) => [...prev, ...nextUploaded]);
      }
      setError(err instanceof Error ? err.message : "Could not upload one or more photos.");
    } finally {
      setUploading(false);
    }
  }

  async function handleRemovePhoto(storageKey: string) {
    setDiscardingKey(storageKey);
    setError(null);
    try {
      await discardHostCarPhotos({ data: { storageKeys: [storageKey] } });
      setPhotos((prev) => prev.filter((item) => item.storageKey !== storageKey));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove photo.");
    } finally {
      setDiscardingKey(null);
    }
  }

  async function handleClearAllPhotos() {
    if (photos.length === 0) return;
    const keys = photos.map((p) => p.storageKey);
    setDiscardingKey("all");
    setError(null);
    try {
      await discardHostCarPhotos({ data: { storageKeys: keys } });
      setPhotos([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not discard uploaded photos.");
    } finally {
      setDiscardingKey(null);
    }
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (uploading) {
      setError("Please wait for photo uploads to finish before submitting.");
      return;
    }
    if (photos.length === 0) {
      setError("Upload at least one vehicle photo before submitting.");
      fileInputRef.current?.focus();
      return;
    }

    const form = new FormData(event.currentTarget);
    const manufacturer = String(form.get("manufacturer") ?? "").trim();
    const model = String(form.get("model") ?? "").trim();
    const modelYear = String(form.get("modelYear") ?? "").trim();

    setPending(true);
    setError(null);

    try {
      const result = await submitHostCarEnquiry({
        data: {
          contactName: String(form.get("contactName") ?? ""),
          phone: String(form.get("phone") ?? ""),
          email: String(form.get("email") ?? ""),
          manufacturer,
          model,
          modelYear: modelYear ? Number(modelYear) : 0,
          transmission: String(form.get("transmission") ?? "automatic"),
          fuel: String(form.get("fuel") ?? ""),
          odometerKm: String(form.get("odometerKm") ?? "").trim()
            ? Number(String(form.get("odometerKm") ?? ""))
            : -1,
          registrationState: String(form.get("registrationState") ?? ""),
          notes: String(form.get("notes") ?? ""),
          photos: photos.map((p) => ({
            storageKey: p.storageKey,
            fileName: p.fileName,
            contentType: p.contentType,
            byteSize: p.byteSize,
          })),
          companyWebsite: String(form.get("companyWebsite") ?? ""),
        },
      });

      if (!result.ok) {
        setError(result.error);
      } else {
        setSubmittedCar({
          label: `${manufacturer} ${model}`.trim(),
          photoCount: photos.length,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit your car details.");
    } finally {
      setPending(false);
    }
  }

  if (submittedCar) {
    const waHref = whatsAppHrefBuilder ? whatsAppHrefBuilder(submittedCar.label) : null;
    return (
      <div className="motion-fade rounded-card border border-line bg-surface p-6 sm:p-8">
        <div className="flex items-center gap-3 text-accent">
          <CheckCircle2 size={22} strokeWidth={1.75} aria-hidden="true" />
          <h2 className="font-display text-2xl text-ink sm:text-3xl">Vehicle submission received</h2>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Thank you. Your submission for{" "}
          <span className="font-medium text-ink">{submittedCar.label || "your vehicle"}</span>
          {submittedCar.photoCount > 0 ? ` (${submittedCar.photoCount} photo${submittedCar.photoCount === 1 ? "" : "s"} attached)` : ""}{" "}
          is saved for manual team review. Submitted owner vehicles are never published to the live website
          automatically—our staff will review condition, terms, and documentation with you first.
        </p>
        {waHref ? (
          <p className="mt-6">
            <a
              className="inline-flex h-11 items-center gap-2 rounded-control border border-line bg-[#101214] px-5 text-sm font-medium text-ink transition hover:border-accent"
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span>Continue on WhatsApp</span>
              <ArrowRight size={15} aria-hidden="true" />
            </a>
          </p>
        ) : null}
      </div>
    );
  }

  const fallbackWhatsApp = whatsAppHrefBuilder ? whatsAppHrefBuilder() : null;

  return (
    <form
      onSubmit={onSubmit}
      className="rounded-card border border-line bg-surface p-6 sm:p-8"
      noValidate
    >
      <h2 className="font-display text-2xl text-ink sm:text-3xl">Find out if your car is a fit</h2>
      <p className="mt-2 text-sm text-muted">
        Start with the details below so our team can review your specific car—not just send you generic information on WhatsApp. Submitting an enquiry is not a commitment to host.
      </p>

      <div className="hp" aria-hidden="true">
        <label>
          Company website
          <input name="companyWebsite" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      {/* Owner Details */}
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <label className="text-sm font-medium text-[#d5d9df]">
          Contact name
          <input name="contactName" autoComplete="name" required maxLength={80} className={`${control} h-11`} />
        </label>
        <label className="text-sm font-medium text-[#d5d9df]">
          Phone number
          <input name="phone" autoComplete="tel" inputMode="tel" required className={`${control} h-11`} />
        </label>
        <label className="text-sm font-medium text-[#d5d9df]">
          Email
          <input name="email" type="email" autoComplete="email" required className={`${control} h-11`} />
        </label>
      </div>

      {/* Vehicle Specifications */}
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <label className="text-sm font-medium text-[#d5d9df]">
          Manufacturer / Brand
          <input
            name="manufacturer"
            required
            maxLength={80}
            placeholder="e.g. Porsche, BMW, Mercedes-Benz"
            className={`${control} h-11`}
          />
        </label>
        <label className="text-sm font-medium text-[#d5d9df]">
          Model
          <input
            name="model"
            required
            maxLength={80}
            placeholder="e.g. 530d M Sport, Macan"
            className={`${control} h-11`}
          />
        </label>
        <label className="text-sm font-medium text-[#d5d9df]">
          Model year
          <input
            name="modelYear"
            type="number"
            min={1980}
            max={2100}
            required
            placeholder="e.g. 2023"
            className={`${control} h-11 tabular-nums`}
          />
        </label>
        <label className="text-sm font-medium text-[#d5d9df]">
          Transmission
          <select name="transmission" defaultValue="automatic" className={`${control} h-11`}>
            <option value="automatic">Automatic</option>
            <option value="manual">Manual</option>
          </select>
        </label>
        <label className="text-sm font-medium text-[#d5d9df]">
          Fuel type
          <input
            name="fuel"
            required
            maxLength={40}
            placeholder="e.g. Petrol, Diesel, Hybrid"
            className={`${control} h-11`}
          />
        </label>
        <label className="text-sm font-medium text-[#d5d9df]">
          Odometer reading (km)
          <input
            name="odometerKm"
            type="number"
            min={0}
            max={1000000}
            required
            placeholder="e.g. 18500"
            className={`${control} h-11 tabular-nums`}
          />
        </label>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium text-[#d5d9df]">
          Registration state
          <input
            name="registrationState"
            required
            maxLength={60}
            placeholder="e.g. Karnataka (KA)"
            className={`${control} h-11`}
          />
        </label>
        <label className="text-sm font-medium text-[#d5d9df]">
          Notes & expectations <span className="font-normal text-muted">(optional)</span>
          <input
            name="notes"
            maxLength={1200}
            placeholder="Service history, insurance status, city availability, or terms"
            className={`${control} h-11`}
          />
        </label>
      </div>

      {/* Multi-Photo Upload Section */}
      <div className="mt-6 rounded-card border border-line bg-[#121518] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-ink">Vehicle photos</p>
            <p className="mt-0.5 text-xs text-muted">
              At least 1 photo required · JPEG, PNG, WebP · max 20 MB each · original quality · up to {MAX_PHOTOS} photos.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            {photos.length > 0 ? (
              <button
                type="button"
                disabled={discardingKey !== null || uploading}
                onClick={handleClearAllPhotos}
                className="inline-flex h-10 items-center rounded-control border border-line px-3 text-xs font-medium text-muted transition hover:border-danger/60 hover:text-danger disabled:opacity-50"
              >
                {discardingKey === "all" ? "Clearing…" : "Discard all"}
              </button>
            ) : null}
            <button
              type="button"
              disabled={uploading || photos.length >= MAX_PHOTOS}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex h-10 items-center gap-2 rounded-control border border-line bg-surface px-4 text-xs font-semibold text-ink transition hover:border-accent disabled:opacity-50"
            >
              {uploading ? <Upload size={14} aria-hidden="true" /> : <ImagePlus size={14} aria-hidden="true" />}
              <span>{uploading ? `Uploading ${uploadProgress}…` : "Add car photos"}</span>
            </button>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileSelect}
            className="sr-only"
          />
        </div>

        {photos.length > 0 ? (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {photos.map((photo) => (
              <div
                key={photo.storageKey}
                className="overflow-hidden rounded-control border border-line bg-surface"
              >
                <div className="aspect-[4/3] w-full bg-[#101214]">
                  <img
                    src={photo.previewSrc}
                    alt={photo.fileName || "Uploaded car photo"}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-line px-2.5 py-2 text-[11px] text-muted">
                  <span className="truncate tabular-nums" title={photo.fileName}>
                    {formatKilobytes(photo.byteSize)}
                  </span>
                  <button
                    type="button"
                    disabled={discardingKey === photo.storageKey}
                    onClick={() => handleRemovePhoto(photo.storageKey)}
                    aria-label={`Remove ${photo.fileName || "photo"}`}
                    className="inline-flex items-center gap-1 text-danger transition hover:opacity-80 disabled:opacity-50"
                  >
                    <Trash2 size={12} aria-hidden="true" />
                    <span>{discardingKey === photo.storageKey ? "Removing" : "Remove"}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-xs text-muted">At least 1 vehicle photo is required before submitting (up to {MAX_PHOTOS}).</p>
        )}
      </div>

      {error ? (
        <p role="alert" className="mt-4 rounded-control border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-sm text-danger">
          {error}
        </p>
      ) : null}

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={pending || uploading || photos.length === 0}
          className="inline-flex h-11 items-center gap-2 rounded-control bg-accent px-6 text-sm font-semibold text-accent-fg transition-all duration-200 hover:bg-white active:scale-[0.98] disabled:cursor-wait disabled:opacity-70"
        >
          <span>{pending ? "Submitting…" : "Send my car for evaluation"}</span>
          <ArrowRight size={15} strokeWidth={1.8} aria-hidden="true" />
        </button>
        {fallbackWhatsApp ? (
          <a
            href={fallbackWhatsApp}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center rounded-control border border-line px-4 text-sm font-medium text-[#d2d6dc] transition hover:border-accent hover:text-ink"
          >
            Prefer to ask a question? WhatsApp
          </a>
        ) : null}
      </div>
      <p className="mt-3 text-xs leading-5 text-muted">
        Your car details and photos go to our team for review. Submitting does not guarantee acceptance
        or a fixed payout; final terms are discussed before any agreement.
      </p>
    </form>
  );
}
