import { useEffect, useState } from "react";
import { put as putOriginalPhoto } from "@vercel/blob/client";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import {
  adminListVehicles,
  adminSaveVehicle,
  adminPublishVehicle,
  adminDeleteVehicle,
  adminGetVehicle,
  adminPrepareOriginalVehiclePhoto,
  adminAttachOriginalVehiclePhoto,
  adminDeleteVehicleImage,
  adminReorderVehicleImages,
  adminListEnquiries,
  adminUpdateEnquiryStatus,
  adminListPosts,
  adminSavePost,
  adminDeletePost,
  adminListFaqs,
  adminSaveFaq,
  adminReorderFaqs,
  adminDeleteFaq,
  adminListTestimonials,
  adminSaveTestimonial,
  adminReorderTestimonials,
  adminDeleteTestimonial,
  adminGetSettings,
  adminSaveSettings,
} from "@/lib/showbizz/admin";
import { getAdminOverview, type AdminOverview } from "@/lib/showbizz/content";
import { slugifyTitle } from "@/lib/showbizz/validate";

export const Route = createFileRoute("/admin/")({
  component: AdminDashboard,
});

type Tab = "overview" | "vehicles" | "enquiries" | "posts" | "faqs" | "testimonials" | "settings";

type Feedback = { type: "success" | "error"; text: string } | null;

const MAX_CLIENT_IMAGE_BYTES = 20 * 1024 * 1024;
const ALLOWED_IMAGE_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);

function FeedbackBanner({ feedback }: { feedback: Feedback }) {
  if (!feedback) return null;
  return (
    <p
      role={feedback.type === "error" ? "alert" : "status"}
      className={`mb-4 rounded-control border px-3 py-2 text-sm font-medium ${
        feedback.type === "error"
          ? "border-danger/50 bg-danger/10 text-danger"
          : "border-line bg-bg text-ink"
      }`}
    >
      {feedback.text}
    </p>
  );
}

function AdminDashboard() {
  const router = useRouter();
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const [error, setError] = useState<string | null>(null);

  const loadOverview = async () => {
    try {
      const next = await getAdminOverview();
      setOverview(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error loading dashboard.");
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const handleDataMutated = async () => {
    await Promise.all([loadOverview(), router.invalidate()]);
  };

  if (error) {
    return (
      <main className="mx-auto max-w-5xl px-5 py-10">
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      </main>
    );
  }

  if (!overview) {
    return (
      <main className="mx-auto max-w-5xl px-5 py-10">
        <div className="h-40 animate-pulse rounded-card bg-line" />
      </main>
    );
  }

  if (!overview.role) {
    return (
      <main className="mx-auto max-w-3xl px-5 py-10">
        <section className="rounded-card border border-line bg-surface p-6">
          <h1 className="font-display text-3xl">No staff role</h1>
          <p className="mt-3 text-sm text-muted">
            This account is signed in, but it is not on the staff list. An admin operator with database access must grant you a role.
          </p>
          <p className="mt-4 font-mono text-xs uppercase text-muted">User ID</p>
          <p className="mt-1 break-all font-mono text-sm">{overview.userId}</p>
        </section>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-5 py-10">
      <div className="mb-8 flex flex-wrap gap-2 border-b border-line pb-4">
        {(["overview", "vehicles", "enquiries", "posts", "faqs", "testimonials", "settings"] as Tab[]).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`rounded-control px-4 py-2 text-sm font-medium capitalize transition ${
              activeTab === tab
                ? "bg-accent text-accent-fg"
                : "border border-line bg-surface text-ink hover:bg-line/30"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {activeTab === "overview" && <OverviewTab overview={overview} onNavigate={setActiveTab} />}
      {activeTab === "vehicles" && <VehiclesTab onMutate={handleDataMutated} />}
      {activeTab === "enquiries" && <EnquiriesTab onMutate={handleDataMutated} />}
      {activeTab === "posts" && <PostsTab onMutate={handleDataMutated} />}
      {activeTab === "faqs" && <FaqsTab onMutate={handleDataMutated} />}
      {activeTab === "testimonials" && <TestimonialsTab onMutate={handleDataMutated} />}
      {activeTab === "settings" && <SettingsTab role={overview.role} onMutate={handleDataMutated} />}
    </main>
  );
}

// --- OVERVIEW TAB ---
function OverviewTab({
  overview,
  onNavigate,
}: {
  overview: AdminOverview;
  onNavigate: (tab: Tab) => void;
}) {
  const cards: Array<{ label: string; val: string; tab: Tab }> = [
    {
      label: "Vehicles",
      val: `${overview.counts?.publishedVehicles ?? 0} published / ${overview.counts?.vehicles ?? 0} total`,
      tab: "vehicles",
    },
    { label: "New Enquiries", val: String(overview.counts?.newEnquiries ?? 0), tab: "enquiries" },
    { label: "Blog Posts", val: String(overview.counts?.posts ?? 0), tab: "posts" },
    { label: "FAQs", val: String(overview.counts?.faqs ?? 0), tab: "faqs" },
    { label: "Testimonials", val: String(overview.counts?.testimonials ?? 0), tab: "testimonials" },
  ];

  return (
    <section>
      <h1 className="font-display text-3xl">Staff Desk Overview</h1>
      <p className="mt-2 text-sm text-muted">
        Signed in as <span className="font-semibold uppercase">{overview.role}</span>.
      </p>
      <dl className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <button
            key={card.label}
            type="button"
            onClick={() => onNavigate(card.tab)}
            className="rounded-card border border-line bg-surface p-4 text-left transition hover:border-muted/60"
          >
            <dt className="text-xs font-medium uppercase text-muted">{card.label}</dt>
            <dd className="mt-2 text-2xl font-bold tabular-nums">{card.val}</dd>
          </button>
        ))}
      </dl>
    </section>
  );
}

// --- VEHICLES TAB ---
type VehicleSummary = Awaited<ReturnType<typeof adminListVehicles>>[number];
type VehicleDetail = NonNullable<Awaited<ReturnType<typeof adminGetVehicle>>>;

function emptyVehicleDraft(): VehicleDetail {
  return {
    vehicle: {
      id: "",
      slug: "",
      title: "",
      manufacturer: "",
      model: "",
      summary: "",
      description: "",
      category: "",
      seats: null,
      model_year: null,
      transmission: "",
      fuel: "",
      daily_rate_minor: null,
      daily_rate_inr: "",
      currency_code: "INR",
      availability: "unavailable",
      availability_note: "",
      status: "draft",
    },
    images: [],
  };
}


function VehiclesTab({ onMutate }: { onMutate: () => Promise<void> }) {
  const [vehicles, setVehicles] = useState<VehicleSummary[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleDetail | null>(null);
  const [slugTouched, setSlugTouched] = useState(false);
  const [slugValue, setSlugValue] = useState("");
  const [titleValue, setTitleValue] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [pendingPhotos, setPendingPhotos] = useState<File[]>([]);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmDeleteImgId, setConfirmDeleteImgId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback>(null);

  const loadVehicles = async () => {
    setLoading(true);
    try {
      const data = await adminListVehicles();
      setVehicles(data);
    } catch (e) {
      setFeedback({ type: "error", text: e instanceof Error ? e.message : "Failed to load vehicles." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVehicles();
  }, []);

  const openEdit = async (id?: string) => {
    setPendingPhotos([]);
    setFeedback(null);
    setConfirmDeleteImgId(null);
    if (id) {
      try {
        const res = await adminGetVehicle({ data: id });
        if (!res) {
          setFeedback({ type: "error", text: "Vehicle could not be found." });
          return;
        }
        setEditingId(id);
        setSelectedVehicle(res);
        setTitleValue(res.vehicle.title);
        setSlugValue(res.vehicle.slug);
        setSlugTouched(true);
      } catch (err) {
        setFeedback({ type: "error", text: err instanceof Error ? err.message : "Failed to load vehicle." });
      }
    } else {
      const draft = emptyVehicleDraft();
      setEditingId("new");
      setSelectedVehicle(draft);
      setTitleValue("");
      setSlugValue("");
      setSlugTouched(false);
    }
  };

  const handleTitleChange = (nextTitle: string) => {
    setTitleValue(nextTitle);
    if (!slugTouched && editingId === "new") {
      setSlugValue(slugifyTitle(nextTitle));
    }
  };

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedVehicle) return;
    setSaving(true);
    setFeedback(null);

    const form = new FormData(e.currentTarget);
    const data: Record<string, unknown> = {
      id: selectedVehicle.vehicle.id || undefined,
    };
    form.forEach((value, key) => {
      data[key] = typeof value === "string" ? value : "";
    });

    const submitter = (e.nativeEvent as SubmitEvent).submitter;
    if (submitter instanceof HTMLButtonElement && submitter.value === "publish") data.status = "published";

    try {
      const result = await adminSaveVehicle({ data });
      const refreshed = await adminGetVehicle({ data: result.id });
      if (refreshed) {
        setEditingId(result.id);
        setSelectedVehicle(refreshed);
        setTitleValue(refreshed.vehicle.title);
        setSlugValue(refreshed.vehicle.slug);
        setSlugTouched(true);
      }
      if (!refreshed) throw new Error("Vehicle was saved, but could not be reloaded. Open it again from the fleet.");
      if (pendingPhotos.length) {
        try {
          await uploadPhotosForVehicle(result.id, pendingPhotos);
        } catch (err) {
          await onMutate();
          setFeedback({ type: "error", text: "Vehicle saved. Some photos could not be uploaded: " + (err instanceof Error ? err.message : "Retry the remaining photos.") });
          return;
        }
      }
      await loadVehicles();
      await onMutate();
      setFeedback({
        type: "success",
        text: data.status === "published"
          ? "Vehicle saved and published on the website."
          : "Vehicle saved as hidden. Select Published and save to show it on the website.",
      });
    } catch (err) {
      setFeedback({ type: "error", text: err instanceof Error ? err.message : "Failed to save vehicle." });
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async (id: string) => {
    if (saving || uploading) return;
    setSaving(true);
    setFeedback(null);
    try {
      await adminPublishVehicle({ data: id });
      await loadVehicles();
      await onMutate();
      setFeedback({ type: "success", text: "Car published successfully. Open Preview to see its public listing." });
    } catch (err) {
      setFeedback({ type: "error", text: err instanceof Error ? err.message : "Could not publish vehicle." });
    } finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    setFeedback(null);
    try {
      await adminDeleteVehicle({ data: id });
      setConfirmDeleteId(null);
      await loadVehicles();
      await onMutate();
      setFeedback({ type: "success", text: "Vehicle deleted." });
    } catch (err) {
      setFeedback({ type: "error", text: err instanceof Error ? err.message : "Failed to delete vehicle." });
    }
  };

  const handleMoveImg = async (index: number, direction: "up" | "down") => {
    if (!selectedVehicle?.images || !selectedVehicle.vehicle.id) return;
    const images = [...selectedVehicle.images];
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= images.length) return;

    const temp = images[index];
    images[index] = images[targetIndex];
    images[targetIndex] = temp;

    const imageIds = images.map((img) => img.id);
    setFeedback(null);
    try {
      await adminReorderVehicleImages({
        data: {
          vehicleId: selectedVehicle.vehicle.id,
          imageIds,
        },
      });
      const res = await adminGetVehicle({ data: selectedVehicle.vehicle.id });
      if (res) setSelectedVehicle(res);
      await loadVehicles();
      await onMutate();
    } catch (err) {
      setFeedback({ type: "error", text: err instanceof Error ? err.message : "Failed to reorder images." });
    }
  };

  const uploadPhotosForVehicle = async (vehicleId: string, files: File[]) => {
    setUploading(true);
    try {
      for (const file of files) {
        const authorization = await adminPrepareOriginalVehiclePhoto({
          data: { vehicleId, contentType: file.type, byteSize: file.size },
        });
        const blob = await putOriginalPhoto(authorization.pathname, file, {
          access: "public", token: authorization.token, contentType: file.type,
          multipart: file.size > 5 * 1024 * 1024,
        });
        await adminAttachOriginalVehiclePhoto({
          data: { ticket: authorization.ticket, url: blob.url },
        });
        setPendingPhotos((previous) => previous.filter((pending) => pending !== file));
      }
    } finally {
      setUploading(false);
      const refreshed = await adminGetVehicle({ data: vehicleId }).catch(() => null);
      if (refreshed) setSelectedVehicle(refreshed);
      await loadVehicles();
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = "";
    if (!files.length) return;
    for (const file of files) {
      if (!ALLOWED_IMAGE_MIME.has(file.type) || file.size < 12 || file.size > MAX_CLIENT_IMAGE_BYTES) {
        setFeedback({ type: "error", text: file.name + ": Choose a JPEG, PNG or WebP image up to 20 MB." });
        return;
      }
    }
    setPendingPhotos((previous) => [...previous, ...files]);
    setFeedback(null);
  };

  const handleUploadPending = async () => {
    const vehicleId = selectedVehicle?.vehicle.id;
    if (!vehicleId || !pendingPhotos.length || uploading || saving) return;
    setFeedback(null);
    try {
      await uploadPhotosForVehicle(vehicleId, pendingPhotos);
      await onMutate();
      setFeedback({ type: "success", text: "Photos uploaded successfully. Published cars show these photos on the website." });
    } catch (err) {
      setFeedback({ type: "error", text: err instanceof Error ? err.message : "Photo upload failed. Remaining photos are still selected; retry." });
    }
  };

  const handleDeleteImg = async (imgId: string) => {
    if (!selectedVehicle?.vehicle.id) return;
    setFeedback(null);
    try {
      await adminDeleteVehicleImage({ data: imgId });
      setConfirmDeleteImgId(null);
      const res = await adminGetVehicle({ data: selectedVehicle.vehicle.id });
      if (res) setSelectedVehicle(res);
      await loadVehicles();
      await onMutate();
      setFeedback({ type: "success", text: "Image removed." });
    } catch (err) {
      setFeedback({ type: "error", text: err instanceof Error ? err.message : "Failed to delete image." });
    }
  };

  if (editingId && selectedVehicle) {
    const v = selectedVehicle.vehicle;
    return (
      <section className="rounded-card border border-line bg-surface p-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold">{v.id ? `Edit Vehicle: ${v.title}` : "New Vehicle"}</h2>
            {v.id && v.status === "published" ? (
              <Link
                to="/vehicles/$slug"
                params={{ slug: v.slug }}
                className="mt-1 inline-block text-xs text-accent underline"
              >
                Preview live vehicle page →
              </Link>
            ) : null}
          </div>
          <button
            type="button"
            disabled={saving || uploading}
            onClick={() => {
              setEditingId(null);
              setPendingPhotos([]);
              setFeedback(null);
            }}
            className="text-sm underline"
          >
            Back to fleet
          </button>
        </div>

        <FeedbackBanner feedback={feedback} />

        <form key={v.id || "new"} onSubmit={handleSave} className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium uppercase text-muted">Vehicle Name (Title) *</label>
            <input
              name="title"
              value={titleValue}
              onChange={(e) => handleTitleChange(e.target.value)}
              required
              maxLength={120}
              placeholder="e.g. Mercedes-Benz S-Class"
              className="w-full rounded-control border border-line bg-bg p-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium uppercase text-muted">URL Slug *</label>
            <input
              name="slug"
              value={slugValue}
              onChange={(e) => {
                setSlugTouched(true);
                setSlugValue(e.target.value);
              }}
              required
              maxLength={80}
              placeholder="e.g. mercedes-s-class"
              className="w-full rounded-control border border-line bg-bg p-2 text-sm font-mono"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium uppercase text-muted">Manufacturer</label>
            <input
              name="manufacturer"
              defaultValue={v.manufacturer || ""}
              maxLength={80}
              placeholder="e.g. Mercedes-Benz"
              className="w-full rounded-control border border-line bg-bg p-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium uppercase text-muted">Model</label>
            <input
              name="model"
              defaultValue={v.model || ""}
              maxLength={80}
              placeholder="e.g. S 450 4MATIC"
              className="w-full rounded-control border border-line bg-bg p-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium uppercase text-muted">Category</label>
            <input
              name="category"
              defaultValue={v.category || ""}
              maxLength={40}
              placeholder="e.g. Luxury Sedan, SUV"
              className="w-full rounded-control border border-line bg-bg p-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium uppercase text-muted">Daily Rental Rate (INR ₹)</label>
            <input
              name="dailyRateInr"
              type="text"
              inputMode="decimal"
              defaultValue={v.daily_rate_inr ?? ""}
              placeholder="e.g. 2500 or 5000"
              className="w-full rounded-control border border-line bg-bg p-2 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium uppercase text-muted">Publish Status</label>
            <select key={`${v.id}:${v.status}`} name="status" defaultValue={v.status} className="w-full rounded-control border border-line bg-bg p-2 text-sm">
              <option value="draft">Draft (hidden from public)</option>
              <option value="published">Published (live on website)</option>
              <option value="archived">Archived (hidden from public)</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium uppercase text-muted">Availability</label>
            <select name="availability" defaultValue={v.availability} className="w-full rounded-control border border-line bg-bg p-2 text-sm">
              <option value="available">Available</option>
              <option value="unavailable">Unavailable</option>
              <option value="on_request">On Request</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium uppercase text-muted">Transmission</label>
            <select name="transmission" defaultValue={v.transmission || ""} className="w-full rounded-control border border-line bg-bg p-2 text-sm">
              <option value="">Unspecified</option>
              <option value="automatic">Automatic</option>
              <option value="manual">Manual</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium uppercase text-muted">Fuel Type</label>
            <input
              name="fuel"
              defaultValue={v.fuel || ""}
              maxLength={40}
              placeholder="e.g. Petrol, Diesel, Hybrid, Electric"
              className="w-full rounded-control border border-line bg-bg p-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium uppercase text-muted">Seating Capacity</label>
            <input
              name="seats"
              type="number"
              min={1}
              max={60}
              defaultValue={v.seats ?? ""}
              className="w-full rounded-control border border-line bg-bg p-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium uppercase text-muted">Model Year</label>
            <input
              name="modelYear"
              type="number"
              min={1980}
              max={2100}
              defaultValue={v.model_year ?? ""}
              className="w-full rounded-control border border-line bg-bg p-2 text-sm"
            />
          </div>
          <div className="md:col-span-2">
            <label className="mb-1 block text-xs font-medium uppercase text-muted">Availability Note (optional)</label>
            <input
              name="availabilityNote"
              defaultValue={v.availability_note || ""}
              maxLength={300}
              placeholder="e.g. Chauffeur included for city bookings"
              className="w-full rounded-control border border-line bg-bg p-2 text-sm"
            />
          </div>
          <div className="md:col-span-2">
            <label className="mb-1 block text-xs font-medium uppercase text-muted">Summary</label>
            <input
              name="summary"
              defaultValue={v.summary}
              maxLength={300}
              className="w-full rounded-control border border-line bg-bg p-2 text-sm"
            />
          </div>
          <div className="md:col-span-2">
            <label className="mb-1 block text-xs font-medium uppercase text-muted">Description</label>
            <textarea
              name="description"
              rows={4}
              defaultValue={v.description}
              maxLength={20000}
              className="w-full rounded-control border border-line bg-bg p-2 text-sm"
            />
          </div>
          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={saving || uploading}
              className="rounded-control bg-accent px-5 py-2 text-sm font-medium text-accent-fg disabled:opacity-60"
            >
              {saving ? "Saving..." : v.id ? "Save Changes" : "Create Vehicle"}
            </button>
            <button type="submit" value="publish" disabled={saving || uploading} className="ml-3 rounded-control border border-accent px-5 py-2 text-sm font-medium text-ink disabled:opacity-60">
              Save &amp; Publish to Website
            </button>
            <p className="mt-2 text-xs text-muted">Only published cars appear on the public Cars page. You can save a draft privately and publish it later.</p>
          </div>
        </form>

        <div className="mt-8 border-t border-line pt-6">
          <h3 className="mb-2 text-lg font-bold">Vehicle Photos</h3>
          <div className="mb-4 rounded-control border border-line bg-bg p-4">
            <label htmlFor="vehicle-photo-input" className="mb-2 block text-sm font-semibold">Choose vehicle photos</label>
            <p className="mb-3 text-xs text-muted">JPEG, PNG or WebP · up to 20 MB each · original quality. {v.id ? "Choose photos and click Upload Selected Photos." : "Choose photos now; they upload automatically when you save the car."}</p>
            <input id="vehicle-photo-input" type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={uploading || saving} onChange={handleImageUpload} className="block w-full text-sm file:mr-3 file:rounded-control file:border-0 file:bg-accent file:px-4 file:py-2 file:font-semibold file:text-accent-fg" />
            {pendingPhotos.length > 0 ? (
              <div className="mt-3 space-y-2">
                {pendingPhotos.map((file, index) => (
                  <div key={index} className="flex items-center justify-between gap-3 text-xs">
                    <span className="min-w-0 break-all">{file.name} ({(file.size / 1048576).toFixed(1)} MB)</span>
                    <button type="button" disabled={saving || uploading} className="text-danger underline" onClick={() => setPendingPhotos((previous) => previous.filter((_, i) => i !== index))}>Remove</button>
                  </div>
                ))}
                {v.id ? <button type="button" disabled={uploading || saving} onClick={handleUploadPending} className="rounded-control bg-accent px-4 py-2 text-sm font-semibold text-accent-fg disabled:opacity-60">Upload Selected Photos</button> : null}
              </div>
            ) : null}
            {uploading ? <p role="status" className="mt-2 text-sm text-muted">Uploading original photos...</p> : null}
          </div>
          {!v.id ? (
            <p className="text-sm text-muted">Selected photos will be uploaded when you create the vehicle.</p>
          ) : (
            <>
              {selectedVehicle.images.length > 0 ? (
                <div className="mb-4 grid grid-cols-2 gap-4 md:grid-cols-4">
                  {selectedVehicle.images.map((img, idx) => (
                    <div
                      key={img.id}
                      className="relative flex flex-col justify-between overflow-hidden rounded-card border border-line bg-bg"
                    >
                      {img.url ? (
                        <img src={img.url} alt={img.alt} className="h-32 w-full object-cover" />
                      ) : (
                        <div className="flex h-32 items-center justify-center p-2 text-center text-xs text-muted">
                          Stored key: {img.storage_key}
                        </div>
                      )}
                      {idx === 0 ? (
                        <span className="absolute left-2 top-2 rounded bg-bg/85 px-1.5 py-0.5 text-[10px] font-semibold uppercase">
                          Cover
                        </span>
                      ) : null}
                      <div className="flex items-center justify-between border-t border-line bg-surface p-2 text-xs">
                        <div className="space-x-2">
                          {idx > 0 ? (
                            <button type="button" onClick={() => handleMoveImg(idx, "up")} className="underline" title="Move left">
                              ←
                            </button>
                          ) : null}
                          {idx < selectedVehicle.images.length - 1 ? (
                            <button type="button" onClick={() => handleMoveImg(idx, "down")} className="underline" title="Move right">
                              →
                            </button>
                          ) : null}
                        </div>
                        {confirmDeleteImgId === img.id ? (
                          <div className="space-x-2">
                            <button type="button" onClick={() => handleDeleteImg(img.id)} className="font-semibold text-danger underline">
                              Confirm
                            </button>
                            <button type="button" onClick={() => setConfirmDeleteImgId(null)} className="underline">
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button type="button" onClick={() => setConfirmDeleteImgId(img.id)} className="text-danger underline">
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mb-4 text-sm text-muted">No photos uploaded yet.</p>
              )}
            </>
          )}
        </div>
      </section>
    );
  }

  return (
    <section>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">Vehicle Fleet</h2>
        <button
          type="button"
          onClick={() => openEdit()}
          className="rounded-control bg-accent px-4 py-2 text-sm font-medium text-accent-fg"
        >
          + Add Vehicle
        </button>
      </div>
      <FeedbackBanner feedback={feedback} />
      {loading ? (
        <div className="h-24 animate-pulse rounded-card bg-line" />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {vehicles.map((vh) => (
            <article key={vh.id} className="min-w-0 rounded-card border border-line bg-surface p-4">
              <div className="flex items-start gap-3">
                {vh.cover_image_url ? <img src={vh.cover_image_url} alt={vh.title} className="h-16 w-24 shrink-0 rounded-control border border-line object-cover" /> : <div className="flex h-16 w-24 shrink-0 items-center justify-center rounded-control border border-line bg-bg text-xs text-muted">{vh.image_count > 0 ? vh.image_count + " photos" : "No photos"}</div>}
                <div className="min-w-0 flex-1">
                  <h3 className="break-words text-base font-semibold">{vh.title}</h3>
                  <p className="break-words text-xs text-muted">{[vh.manufacturer, vh.model].filter(Boolean).join(" ")}</p>
                  <p className="mt-1 text-xs font-semibold capitalize">{vh.status === "published" ? "Published · Live" : vh.status === "draft" ? "Draft · Hidden" : "Archived · Hidden"}</p>
                </div>
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-2 border-t border-line pt-3 text-xs">
                <div><dt className="text-muted">Category</dt><dd>{vh.category || "—"}</dd></div>
                <div><dt className="text-muted">Internal daily rate</dt><dd>{vh.daily_rate_label || "—"}</dd></div>
                <div><dt className="text-muted">Availability</dt><dd className="capitalize">{vh.availability.replace("_", " ")}</dd></div>
                <div><dt className="text-muted">Photos</dt><dd>{vh.image_count}</dd></div>
              </dl>
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                <button type="button" disabled={saving} onClick={() => openEdit(vh.id)} className="min-h-11 flex-1 rounded-control border border-line bg-bg px-3 py-2 text-sm font-semibold text-ink">Edit</button>
                {vh.status === "published" ? <Link to="/vehicles/$slug" params={{ slug: vh.slug }} className="inline-flex min-h-11 flex-1 items-center justify-center rounded-control bg-accent px-3 py-2 text-sm font-semibold text-accent-fg">Preview</Link> : <button type="button" disabled={saving} onClick={() => handlePublish(vh.id)} className="min-h-11 flex-1 rounded-control bg-accent px-3 py-2 text-sm font-semibold text-accent-fg disabled:opacity-60">Publish</button>}
              </div>
              <div className="mt-2 flex flex-wrap justify-end gap-3 text-xs">
                {confirmDeleteId === vh.id ? <><button type="button" disabled={saving} onClick={() => handleDelete(vh.id)} className="font-semibold text-danger underline">Confirm delete</button><button type="button" onClick={() => setConfirmDeleteId(null)} className="underline">Cancel</button></> : <button type="button" disabled={saving} onClick={() => setConfirmDeleteId(vh.id)} className="text-danger underline">Delete</button>}
              </div>
            </article>
          ))}
          {vehicles.length === 0 ? <p className="rounded-card border border-line p-6 text-sm text-muted">No vehicles found.</p> : null}
        </div>
      )}
    </section>
  );
}

// --- ENQUIRIES TAB ---
type EnquiryRow = Awaited<ReturnType<typeof adminListEnquiries>>[number];
type EnquiryFilter =
  | "all"
  | "booking"
  | "host_car"
  | "car_business_partnership"
  | "creative_collaboration";

const ENQUIRY_TABS: Array<{ id: EnquiryFilter; label: string }> = [
  { id: "all", label: "All" },
  { id: "booking", label: "Booking" },
  { id: "host_car", label: "Host My Car" },
  { id: "car_business_partnership", label: "Car Business Partnership" },
  { id: "creative_collaboration", label: "Creative Collaboration" },
];

function enquiryCategoryLabel(category: string): string {
  switch (category) {
    case "host_car":
      return "Host My Car";
    case "car_business_partnership":
      return "Car Business Partnership";
    case "creative_collaboration":
      return "Creative Collaboration";
    default:
      return "Booking";
  }
}

function safeExternalLink(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function metaString(meta: Record<string, unknown>, key: string): string | null {
  const val = meta[key];
  if (val === null || val === undefined) return null;
  const text = String(val).trim();
  return text ? text : null;
}

function EnquiriesTab({ onMutate }: { onMutate: () => Promise<void> }) {
  const [enquiries, setEnquiries] = useState<EnquiryRow[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<EnquiryFilter>("all");
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<Feedback>(null);

  const loadEnquiries = async () => {
    setLoading(true);
    try {
      const data = await adminListEnquiries();
      setEnquiries(data);
    } catch (e) {
      setFeedback({ type: "error", text: e instanceof Error ? e.message : "Failed to load enquiries." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEnquiries();
  }, []);

  const handleStatusChange = async (id: string, status: string) => {
    setFeedback(null);
    try {
      await adminUpdateEnquiryStatus({ data: { id, status } });
      await loadEnquiries();
      await onMutate();
      setFeedback({ type: "success", text: "Enquiry status updated." });
    } catch (e) {
      setFeedback({ type: "error", text: e instanceof Error ? e.message : "Failed to update enquiry status." });
    }
  };

  const countsByCategory: Record<EnquiryFilter, number> = {
    all: enquiries.length,
    booking: enquiries.filter((e) => e.category === "booking").length,
    host_car: enquiries.filter((e) => e.category === "host_car").length,
    car_business_partnership: enquiries.filter((e) => e.category === "car_business_partnership").length,
    creative_collaboration: enquiries.filter((e) => e.category === "creative_collaboration").length,
  };

  const visibleEnquiries =
    categoryFilter === "all" ? enquiries : enquiries.filter((e) => e.category === categoryFilter);

  return (
    <section>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">Enquiries</h2>
        <div role="tablist" aria-label="Filter enquiries by category" className="flex flex-wrap gap-1.5">
          {ENQUIRY_TABS.map((tab) => {
            const active = categoryFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategoryFilter(tab.id)}
                className={`rounded-control px-3 py-1.5 text-xs font-medium whitespace-nowrap transition ${
                  active
                    ? "bg-accent text-accent-fg"
                    : "border border-line bg-surface text-muted hover:text-ink"
                }`}
              >
                {tab.label} ({countsByCategory[tab.id]})
              </button>
            );
          })}
        </div>
      </div>

      <FeedbackBanner feedback={feedback} />
      {loading ? (
        <div className="h-24 animate-pulse rounded-card bg-line" />
      ) : (
        <div className="overflow-x-auto rounded-card border border-line bg-surface">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="border-b border-line bg-bg text-xs uppercase text-muted">
              <tr>
                <th className="p-3">Contact</th>
                <th className="p-3">Category & Summary</th>
                <th className="p-3">Message & Photos</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Update</th>
              </tr>
            </thead>
            <tbody>
              {visibleEnquiries.map((eq) => {
                const meta = eq.metadata ?? {};
                const portfolioHref = safeExternalLink(meta.portfolioUrl);
                return (
                  <tr key={eq.id} className="border-b border-line align-top last:border-0 hover:bg-bg/50">
                    <td className="p-3">
                      <p className="font-medium">{eq.contact_name}</p>
                      <p className="text-xs text-muted">{eq.phone}</p>
                      <p className="text-xs text-muted">{eq.email || "No email"}</p>
                    </td>
                    <td className="p-3">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-accent">
                        {enquiryCategoryLabel(eq.category)}
                      </p>
                      {eq.category === "booking" ? (
                        <>
                          <p className="mt-1 font-medium">{eq.vehicle_title || "General Enquiry"}</p>
                          {eq.start_on || eq.end_on ? (
                            <p className="mt-1 text-xs tabular-nums text-muted">
                              {eq.start_on || "?"} → {eq.end_on || "?"}
                            </p>
                          ) : (
                            <p className="mt-1 text-xs text-muted">No dates specified</p>
                          )}
                        </>
                      ) : eq.category === "host_car" ? (
                        <div className="mt-1 space-y-0.5 text-xs">
                          <p className="font-medium text-ink">
                            {[metaString(meta, "manufacturer"), metaString(meta, "model")]
                              .filter(Boolean)
                              .join(" ") || "Owner Vehicle"}{" "}
                            {metaString(meta, "modelYear") ? `(${metaString(meta, "modelYear")})` : ""}
                          </p>
                          <p className="text-muted">
                            {[
                              metaString(meta, "transmission"),
                              metaString(meta, "fuel"),
                              meta.odometerKm != null ? `${Number(meta.odometerKm).toLocaleString("en-IN")} km` : null,
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                          {metaString(meta, "registrationState") ? (
                            <p className="text-muted">Reg: {metaString(meta, "registrationState")}</p>
                          ) : null}
                        </div>
                      ) : eq.category === "car_business_partnership" ? (
                        <div className="mt-1 space-y-0.5 text-xs">
                          <p className="font-medium text-ink">
                            {metaString(meta, "rentalArrangementLabel") || "Partnership"}
                          </p>
                          {metaString(meta, "preferredVehicle") ? (
                            <p className="text-muted">Vehicle: {metaString(meta, "preferredVehicle")}</p>
                          ) : null}
                          {metaString(meta, "acquisitionBudget") ? (
                            <p className="text-muted">Budget: {metaString(meta, "acquisitionBudget")}</p>
                          ) : null}
                        </div>
                      ) : (
                        <div className="mt-1 space-y-0.5 text-xs">
                          <p className="font-medium text-ink">
                            {metaString(meta, "collaborationTypeLabel") || "Creative Collaboration"}
                          </p>
                          {metaString(meta, "portfolioUrl") ? (
                            portfolioHref ? (
                              <a
                                href={portfolioHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="block max-w-[220px] truncate text-accent underline"
                              >
                                {metaString(meta, "portfolioUrl")}
                              </a>
                            ) : (
                              <p className="max-w-[220px] truncate text-muted">{metaString(meta, "portfolioUrl")}</p>
                            )
                          ) : null}
                        </div>
                      )}
                    </td>
                    <td className="max-w-sm p-3 text-xs">
                      <p className="whitespace-pre-wrap">{eq.message}</p>
                      {eq.photos && eq.photos.length > 0 ? (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {eq.photos.map((photo) =>
                            photo.public_url ? (
                              <a
                                key={photo.id}
                                href={photo.public_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="block overflow-hidden rounded border border-line bg-bg"
                                title={photo.file_name || "View owner photo"}
                              >
                                <img
                                  src={photo.public_url}
                                  alt={photo.file_name || "Owner uploaded car photo"}
                                  className="h-14 w-20 object-cover"
                                />
                              </a>
                            ) : (
                              <span
                                key={photo.id}
                                className="inline-flex h-14 items-center rounded border border-line bg-bg px-2 text-[10px] text-muted"
                              >
                                {photo.file_name || photo.storage_key}
                              </span>
                            ),
                          )}
                        </div>
                      ) : null}
                    </td>
                    <td className="p-3">
                      <span
                        className={`rounded px-2 py-1 text-xs font-semibold ${
                          eq.status === "new" ? "bg-accent/20 text-accent" : "bg-line text-ink"
                        }`}
                      >
                        {eq.status.replace("_", " ")}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      <select
                        aria-label={`Status for ${eq.contact_name}`}
                        value={eq.status}
                        onChange={(e) => handleStatusChange(eq.id, e.target.value)}
                        className="rounded-control border border-line bg-bg p-1.5 text-xs"
                      >
                        <option value="new">New</option>
                        <option value="in_progress">In Progress</option>
                        <option value="closed">Closed</option>
                      </select>
                    </td>
                  </tr>
                );
              })}
              {visibleEnquiries.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-muted">
                    No enquiries found in this category.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

// --- POSTS TAB ---
type PostRow = Awaited<ReturnType<typeof adminListPosts>>[number];

function PostsTab({ onMutate }: { onMutate: () => Promise<void> }) {
  const [posts, setPosts] = useState<PostRow[]>([]);
  const [editingPost, setEditingPost] = useState<Partial<PostRow> | null>(null);
  const [titleVal, setTitleVal] = useState("");
  const [slugVal, setSlugVal] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback>(null);

  const loadPosts = async () => {
    setLoading(true);
    try {
      const data = await adminListPosts();
      setPosts(data);
    } catch (e) {
      setFeedback({ type: "error", text: e instanceof Error ? e.message : "Failed to load posts." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPosts();
  }, []);

  const openPost = (post?: PostRow) => {
    setFeedback(null);
    if (post) {
      setEditingPost(post);
      setTitleVal(post.title);
      setSlugVal(post.slug);
      setSlugTouched(true);
    } else {
      setEditingPost({});
      setTitleVal("");
      setSlugVal("");
      setSlugTouched(false);
    }
  };

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    const form = new FormData(e.currentTarget);
    const data: Record<string, unknown> = { id: editingPost?.id || undefined };
    form.forEach((value, key) => {
      data[key] = typeof value === "string" ? value : "";
    });
    try {
      await adminSavePost({ data });
      setEditingPost(null);
      await loadPosts();
      await onMutate();
      setFeedback({ type: "success", text: "Blog post saved." });
    } catch (err) {
      setFeedback({ type: "error", text: err instanceof Error ? err.message : "Failed to save post." });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setFeedback(null);
    try {
      await adminDeletePost({ data: id });
      setConfirmDeleteId(null);
      await loadPosts();
      await onMutate();
      setFeedback({ type: "success", text: "Blog post deleted." });
    } catch (err) {
      setFeedback({ type: "error", text: err instanceof Error ? err.message : "Failed to delete post." });
    }
  };

  if (editingPost !== null) {
    return (
      <section className="rounded-card border border-line bg-surface p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-bold">{editingPost.id ? "Edit Blog Post" : "New Blog Post"}</h3>
          <button type="button" onClick={() => setEditingPost(null)} className="text-sm underline">
            Cancel
          </button>
        </div>
        <FeedbackBanner feedback={feedback} />
        <form key={editingPost.id || "new"} onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium uppercase text-muted">Title *</label>
            <input
              name="title"
              value={titleVal}
              onChange={(e) => {
                setTitleVal(e.target.value);
                if (!slugTouched && !editingPost.id) setSlugVal(slugifyTitle(e.target.value));
              }}
              placeholder="Post Title"
              required
              maxLength={140}
              className="w-full rounded border border-line bg-bg p-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium uppercase text-muted">Slug *</label>
            <input
              name="slug"
              value={slugVal}
              onChange={(e) => {
                setSlugTouched(true);
                setSlugVal(e.target.value);
              }}
              placeholder="post-slug"
              required
              maxLength={80}
              className="w-full rounded border border-line bg-bg p-2 font-mono text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium uppercase text-muted">Excerpt</label>
            <textarea
              name="excerpt"
              defaultValue={editingPost.excerpt || ""}
              maxLength={300}
              placeholder="Short summary for the journal list"
              className="w-full rounded border border-line bg-bg p-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium uppercase text-muted">Body</label>
            <textarea
              name="bodyMarkdown"
              rows={8}
              defaultValue={editingPost.body_markdown || ""}
              placeholder="Article content"
              className="w-full rounded border border-line bg-bg p-2 text-sm"
            />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium uppercase text-muted">SEO Meta Title (optional, max 70)</label>
              <input
                name="metaTitle"
                defaultValue={editingPost.meta_title || ""}
                maxLength={70}
                className="w-full rounded border border-line bg-bg p-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium uppercase text-muted">Status</label>
              <select name="status" defaultValue={editingPost.status || "draft"} className="w-full rounded border border-line bg-bg p-2 text-sm">
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium uppercase text-muted">SEO Meta Description (optional, max 160)</label>
            <input
              name="metaDescription"
              defaultValue={editingPost.meta_description || ""}
              maxLength={160}
              className="w-full rounded border border-line bg-bg p-2 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="rounded bg-accent px-4 py-2 text-sm font-medium text-accent-fg disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save Post"}
          </button>
        </form>
      </section>
    );
  }

  return (
    <section>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-bold">Blog Posts</h2>
        <button type="button" onClick={() => openPost()} className="rounded bg-accent px-4 py-2 text-sm font-medium text-accent-fg">
          + Add Post
        </button>
      </div>
      <FeedbackBanner feedback={feedback} />
      {loading ? (
        <div className="h-24 animate-pulse rounded-card bg-line" />
      ) : (
        <div className="overflow-x-auto rounded-card border border-line bg-surface">
          <table className="w-full min-w-[480px] text-left text-sm">
            <thead className="border-b border-line bg-bg text-xs uppercase text-muted">
              <tr>
                <th className="p-3">Title</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {posts.map((p) => (
                <tr key={p.id} className="border-b border-line last:border-0">
                  <td className="p-3 font-medium">{p.title}</td>
                  <td className="p-3">
                    <span className="text-xs capitalize">{p.status}</span>
                  </td>
                  <td className="p-3 text-right text-xs">
                    <div className="inline-flex gap-3">
                      {p.status === "published" ? (
                        <Link to="/blog/$slug" params={{ slug: p.slug }} className="underline">
                          View
                        </Link>
                      ) : null}
                      <button type="button" onClick={() => openPost(p)} className="text-accent underline">
                        Edit
                      </button>
                      {confirmDeleteId === p.id ? (
                        <>
                          <button type="button" onClick={() => handleDelete(p.id)} className="font-semibold text-danger underline">
                            Confirm
                          </button>
                          <button type="button" onClick={() => setConfirmDeleteId(null)} className="underline">
                            Cancel
                          </button>
                        </>
                      ) : (
                        <button type="button" onClick={() => setConfirmDeleteId(p.id)} className="text-danger underline">
                          Delete
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {posts.length === 0 && (
                <tr>
                  <td colSpan={3} className="p-6 text-center text-muted">
                    No blog posts yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

// --- FAQS TAB ---
type FaqRow = Awaited<ReturnType<typeof adminListFaqs>>[number];

function FaqsTab({ onMutate }: { onMutate: () => Promise<void> }) {
  const [faqs, setFaqs] = useState<FaqRow[]>([]);
  const [editingFaq, setEditingFaq] = useState<Partial<FaqRow> | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback>(null);

  const loadFaqs = async () => {
    setLoading(true);
    try {
      const data = await adminListFaqs();
      setFaqs(data);
    } catch (e) {
      setFeedback({ type: "error", text: e instanceof Error ? e.message : "Failed to load FAQs." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFaqs();
  }, []);

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    const form = new FormData(e.currentTarget);
    const data: Record<string, unknown> = { id: editingFaq?.id || undefined };
    form.forEach((v, k) => {
      data[k] = typeof v === "string" ? v : "";
    });
    try {
      await adminSaveFaq({ data });
      setEditingFaq(null);
      await loadFaqs();
      await onMutate();
      setFeedback({ type: "success", text: "FAQ saved." });
    } catch (err) {
      setFeedback({ type: "error", text: err instanceof Error ? err.message : "Failed to save FAQ." });
    } finally {
      setSaving(false);
    }
  };

  const handleMove = async (index: number, direction: "up" | "down") => {
    const target = direction === "up" ? index - 1 : index + 1;
    if (target < 0 || target >= faqs.length) return;
    const next = [...faqs];
    const tmp = next[index];
    next[index] = next[target];
    next[target] = tmp;
    setFeedback(null);
    try {
      await adminReorderFaqs({ data: { faqIds: next.map((f) => f.id) } });
      await loadFaqs();
      await onMutate();
    } catch (err) {
      setFeedback({ type: "error", text: err instanceof Error ? err.message : "Failed to reorder FAQs." });
    }
  };

  const handleDelete = async (id: string) => {
    setFeedback(null);
    try {
      await adminDeleteFaq({ data: id });
      setConfirmDeleteId(null);
      await loadFaqs();
      await onMutate();
      setFeedback({ type: "success", text: "FAQ deleted." });
    } catch (err) {
      setFeedback({ type: "error", text: err instanceof Error ? err.message : "Failed to delete FAQ." });
    }
  };

  if (editingFaq !== null) {
    return (
      <section className="rounded-card border border-line bg-surface p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-bold">{editingFaq.id ? "Edit FAQ" : "New FAQ"}</h3>
          <button type="button" onClick={() => setEditingFaq(null)} className="text-sm underline">
            Cancel
          </button>
        </div>
        <FeedbackBanner feedback={feedback} />
        <form key={editingFaq.id || "new"} onSubmit={handleSave} className="space-y-4">
          <input
            name="question"
            defaultValue={editingFaq.question || ""}
            placeholder="Question (min 5 characters)"
            required
            minLength={5}
            maxLength={200}
            className="w-full rounded border border-line bg-bg p-2 text-sm"
          />
          <textarea
            name="answer"
            rows={4}
            defaultValue={editingFaq.answer || ""}
            placeholder="Answer (min 5 characters)"
            required
            minLength={5}
            maxLength={4000}
            className="w-full rounded border border-line bg-bg p-2 text-sm"
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <select name="status" defaultValue={editingFaq.status || "draft"} className="w-full rounded border border-line bg-bg p-2 text-sm">
              <option value="draft">Draft</option>
              <option value="published">Published</option>
            </select>
            <input
              name="sortOrder"
              type="number"
              defaultValue={editingFaq.sort_order ?? ""}
              placeholder="Display order (optional)"
              className="w-full rounded border border-line bg-bg p-2 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="rounded bg-accent px-4 py-2 text-sm font-medium text-accent-fg disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save FAQ"}
          </button>
        </form>
      </section>
    );
  }

  return (
    <section>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-bold">FAQs</h2>
        <button
          type="button"
          onClick={() => {
            setFeedback(null);
            setEditingFaq({});
          }}
          className="rounded bg-accent px-4 py-2 text-sm font-medium text-accent-fg"
        >
          + Add FAQ
        </button>
      </div>
      <FeedbackBanner feedback={feedback} />
      {loading ? (
        <div className="h-24 animate-pulse rounded-card bg-line" />
      ) : (
        <div className="overflow-x-auto rounded-card border border-line bg-surface">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead className="border-b border-line bg-bg text-xs uppercase text-muted">
              <tr>
                <th className="p-3">Order</th>
                <th className="p-3">Question</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {faqs.map((f, idx) => (
                <tr key={f.id} className="border-b border-line last:border-0">
                  <td className="p-3 text-xs">
                    <div className="inline-flex gap-2">
                      {idx > 0 ? (
                        <button type="button" onClick={() => handleMove(idx, "up")} className="underline" title="Move up">
                          ↑
                        </button>
                      ) : null}
                      {idx < faqs.length - 1 ? (
                        <button type="button" onClick={() => handleMove(idx, "down")} className="underline" title="Move down">
                          ↓
                        </button>
                      ) : null}
                    </div>
                  </td>
                  <td className="p-3 font-medium">{f.question}</td>
                  <td className="p-3">
                    <span className="text-xs capitalize">{f.status}</span>
                  </td>
                  <td className="p-3 text-right text-xs">
                    <div className="inline-flex gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setFeedback(null);
                          setEditingFaq(f);
                        }}
                        className="text-accent underline"
                      >
                        Edit
                      </button>
                      {confirmDeleteId === f.id ? (
                        <>
                          <button type="button" onClick={() => handleDelete(f.id)} className="font-semibold text-danger underline">
                            Confirm
                          </button>
                          <button type="button" onClick={() => setConfirmDeleteId(null)} className="underline">
                            Cancel
                          </button>
                        </>
                      ) : (
                        <button type="button" onClick={() => setConfirmDeleteId(f.id)} className="text-danger underline">
                          Delete
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {faqs.length === 0 && (
                <tr>
                  <td colSpan={4} className="p-6 text-center text-muted">
                    No FAQs yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

// --- TESTIMONIALS TAB ---
type TestimonialRow = Awaited<ReturnType<typeof adminListTestimonials>>[number];

function TestimonialsTab({ onMutate }: { onMutate: () => Promise<void> }) {
  const [items, setItems] = useState<TestimonialRow[]>([]);
  const [editingItem, setEditingItem] = useState<Partial<TestimonialRow> | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback>(null);

  const loadItems = async () => {
    setLoading(true);
    try {
      const data = await adminListTestimonials();
      setItems(data);
    } catch (e) {
      setFeedback({ type: "error", text: e instanceof Error ? e.message : "Failed to load testimonials." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadItems();
  }, []);

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    const form = new FormData(e.currentTarget);
    const data: Record<string, unknown> = { id: editingItem?.id || undefined };
    form.forEach((v, k) => {
      data[k] = typeof v === "string" ? v : "";
    });
    try {
      await adminSaveTestimonial({ data });
      setEditingItem(null);
      await loadItems();
      await onMutate();
      setFeedback({ type: "success", text: "Testimonial saved." });
    } catch (err) {
      setFeedback({ type: "error", text: err instanceof Error ? err.message : "Failed to save testimonial." });
    } finally {
      setSaving(false);
    }
  };

  const handleMove = async (index: number, direction: "up" | "down") => {
    const target = direction === "up" ? index - 1 : index + 1;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const tmp = next[index];
    next[index] = next[target];
    next[target] = tmp;
    setFeedback(null);
    try {
      await adminReorderTestimonials({ data: { testimonialIds: next.map((t) => t.id) } });
      await loadItems();
      await onMutate();
    } catch (err) {
      setFeedback({ type: "error", text: err instanceof Error ? err.message : "Failed to reorder testimonials." });
    }
  };

  const handleDelete = async (id: string) => {
    setFeedback(null);
    try {
      await adminDeleteTestimonial({ data: id });
      setConfirmDeleteId(null);
      await loadItems();
      await onMutate();
      setFeedback({ type: "success", text: "Testimonial deleted." });
    } catch (err) {
      setFeedback({ type: "error", text: err instanceof Error ? err.message : "Failed to delete testimonial." });
    }
  };

  if (editingItem !== null) {
    return (
      <section className="rounded-card border border-line bg-surface p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-bold">{editingItem.id ? "Edit Testimonial" : "New Testimonial"}</h3>
          <button type="button" onClick={() => setEditingItem(null)} className="text-sm underline">
            Cancel
          </button>
        </div>
        <FeedbackBanner feedback={feedback} />
        <form key={editingItem.id || "new"} onSubmit={handleSave} className="space-y-4">
          <p className="text-sm text-muted">Enter a genuine customer review. Choose Published to display it on the website; Draft keeps it private.</p>
          <label className="block text-xs font-semibold text-muted">Customer / Author name</label>
          <input
            name="authorName"
            defaultValue={editingItem.author_name || ""}
            placeholder="Author Name (2–80 characters)"
            required
            minLength={2}
            maxLength={80}
            className="w-full rounded border border-line bg-bg p-2 text-sm"
          />
          <label className="block text-xs font-semibold text-muted">Customer's actual testimonial (quote)</label>
          <textarea
            name="quote"
            rows={3}
            defaultValue={editingItem.quote || ""}
            placeholder="Quote (10–600 characters)"
            required
            minLength={10}
            maxLength={600}
            className="w-full rounded border border-line bg-bg p-2 text-sm"
          />
          <label className="block text-xs font-semibold text-muted">Attribution / role (optional) — e.g. Luxury car rental customer, Bengaluru</label>
          <input
            name="attribution"
            defaultValue={editingItem.attribution || ""}
            placeholder="Attribution / Role (optional)"
            maxLength={80}
            className="w-full rounded border border-line bg-bg p-2 text-sm"
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <select name="status" defaultValue={editingItem.status || "draft"} className="w-full rounded border border-line bg-bg p-2 text-sm">
              <option value="draft">Draft</option>
              <option value="published">Published</option>
            </select>
            <input
              name="sortOrder"
              type="number"
              defaultValue={editingItem.sort_order ?? ""}
              placeholder="Display order (optional)"
              className="w-full rounded border border-line bg-bg p-2 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="rounded bg-accent px-4 py-2 text-sm font-medium text-accent-fg disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save Testimonial"}
          </button>
        </form>
      </section>
    );
  }

  return (
    <section>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-bold">Testimonials</h2>
        <button
          type="button"
          onClick={() => {
            setFeedback(null);
            setEditingItem({});
          }}
          className="rounded bg-accent px-4 py-2 text-sm font-medium text-accent-fg"
        >
          + Add Testimonial
        </button>
      </div>
      <FeedbackBanner feedback={feedback} />
      {loading ? (
        <div className="h-24 animate-pulse rounded-card bg-line" />
      ) : (
        <div className="overflow-x-auto rounded-card border border-line bg-surface">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead className="border-b border-line bg-bg text-xs uppercase text-muted">
              <tr>
                <th className="p-3">Order</th>
                <th className="p-3">Author</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((t, idx) => (
                <tr key={t.id} className="border-b border-line last:border-0">
                  <td className="p-3 text-xs">
                    <div className="inline-flex gap-2">
                      {idx > 0 ? (
                        <button type="button" onClick={() => handleMove(idx, "up")} className="underline" title="Move up">
                          ↑
                        </button>
                      ) : null}
                      {idx < items.length - 1 ? (
                        <button type="button" onClick={() => handleMove(idx, "down")} className="underline" title="Move down">
                          ↓
                        </button>
                      ) : null}
                    </div>
                  </td>
                  <td className="p-3 font-medium">{t.author_name}</td>
                  <td className="p-3">
                    <span className="text-xs capitalize">{t.status}</span>
                  </td>
                  <td className="p-3 text-right text-xs">
                    <div className="inline-flex gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setFeedback(null);
                          setEditingItem(t);
                        }}
                        className="text-accent underline"
                      >
                        Edit
                      </button>
                      {confirmDeleteId === t.id ? (
                        <>
                          <button type="button" onClick={() => handleDelete(t.id)} className="font-semibold text-danger underline">
                            Confirm
                          </button>
                          <button type="button" onClick={() => setConfirmDeleteId(null)} className="underline">
                            Cancel
                          </button>
                        </>
                      ) : (
                        <button type="button" onClick={() => setConfirmDeleteId(t.id)} className="text-danger underline">
                          Delete
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={4} className="p-6 text-center text-muted">
                    No testimonials yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

// --- SETTINGS TAB ---
function SettingsTab({ role, onMutate }: { role: string; onMutate: () => Promise<void> }) {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);

  useEffect(() => {
    setLoading(true);
    adminGetSettings()
      .then((data) => setSettings(data))
      .catch((err) => setFeedback({ type: "error", text: err instanceof Error ? err.message : "Failed to load settings." }))
      .finally(() => setLoading(false));
  }, []);

  const updateField = (key: string, value: string) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      await adminSaveSettings({ data: settings });
      await onMutate();
      setFeedback({ type: "success", text: "Settings saved and published to the website." });
    } catch (err) {
      setFeedback({ type: "error", text: err instanceof Error ? err.message : "Failed to save settings." });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="h-48 max-w-2xl animate-pulse rounded-card bg-line" />;
  }

  return (
    <section className="max-w-2xl rounded-card border border-line bg-surface p-6">
      <h2 className="mb-4 text-xl font-bold">Site Settings</h2>
      <FeedbackBanner feedback={feedback} />
      <form onSubmit={handleSave} className="space-y-4">
        <div>
          <label className="mb-1 block text-xs font-medium uppercase text-muted">
            WhatsApp Business Number (E.164, e.g. +919876543210)
          </label>
          <input
            name="whatsapp_e164"
            value={settings.whatsapp_e164 ?? ""}
            onChange={(e) => updateField("whatsapp_e164", e.target.value)}
            className="w-full rounded border border-line bg-bg p-2 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium uppercase text-muted">Public Email</label>
          <input
            name="public_email"
            type="email"
            value={settings.public_email ?? ""}
            onChange={(e) => updateField("public_email", e.target.value)}
            className="w-full rounded border border-line bg-bg p-2 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium uppercase text-muted">Public Phone</label>
          <input
            name="public_phone"
            value={settings.public_phone ?? ""}
            onChange={(e) => updateField("public_phone", e.target.value)}
            className="w-full rounded border border-line bg-bg p-2 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium uppercase text-muted">Address</label>
          <textarea
            name="address"
            rows={2}
            value={settings.address ?? ""}
            onChange={(e) => updateField("address", e.target.value)}
            className="w-full rounded border border-line bg-bg p-2 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium uppercase text-muted">
            Instagram URL (https:// — overrides default when set)
          </label>
          <input
            name="instagram_url"
            type="url"
            value={settings.instagram_url ?? ""}
            onChange={(e) => updateField("instagram_url", e.target.value)}
            className="w-full rounded border border-line bg-bg p-2 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium uppercase text-muted">
            Facebook URL (https:// — overrides default when set)
          </label>
          <input
            name="facebook_url"
            type="url"
            value={settings.facebook_url ?? ""}
            onChange={(e) => updateField("facebook_url", e.target.value)}
            className="w-full rounded border border-line bg-bg p-2 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium uppercase text-muted">X / Twitter URL (https://)</label>
          <input
            name="x_url"
            type="url"
            value={settings.x_url ?? ""}
            onChange={(e) => updateField("x_url", e.target.value)}
            className="w-full rounded border border-line bg-bg p-2 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium uppercase text-muted">YouTube URL (https://)</label>
          <input
            name="youtube_url"
            type="url"
            value={settings.youtube_url ?? ""}
            onChange={(e) => updateField("youtube_url", e.target.value)}
            className="w-full rounded border border-line bg-bg p-2 text-sm"
          />
        </div>

        {role === "admin" ? (
          <button
            type="submit"
            disabled={saving}
            className="rounded bg-accent px-5 py-2 text-sm font-medium text-accent-fg disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save Settings"}
          </button>
        ) : (
          <p className="text-xs text-muted">Admin role required to save settings.</p>
        )}
      </form>
    </section>
  );
}
