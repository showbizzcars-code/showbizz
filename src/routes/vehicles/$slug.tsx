import { useEffect, useState } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { EnquiryForm } from "@/components/site/enquiry-form";
import { Reveal } from "@/components/site/motion";
import { SiteShell } from "@/components/site/shell";
import { VehicleImageFrame } from "@/components/site/vehicle-card";
import { DEFAULT_DESCRIPTION } from "@/lib/showbizz/brand";
import { getPublishedVehicle } from "@/lib/showbizz/content";
import { availabilityLabel, enquiryWhatsAppHref } from "@/lib/showbizz/present";
import { documentHead, metaDescription, vehicleJsonLd } from "@/lib/showbizz/seo";

export const Route = createFileRoute("/vehicles/$slug")({
  loader: async ({ params }) => {
    const data = await getPublishedVehicle({ data: params.slug });
    if (!data) throw notFound();
    return data;
  },
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ title: "Car" }] };
    const { vehicle, origin } = loaderData;
    return documentHead({
      title: vehicle.title,
      description: metaDescription(vehicle.summary || vehicle.description, DEFAULT_DESCRIPTION),
      path: `/vehicles/${vehicle.slug}`,
      jsonLd: vehicleJsonLd(vehicle, origin ? `${origin}/vehicles/${vehicle.slug}` : null),
    });
  },
  notFoundComponent: VehicleMissing,
  component: VehiclePage,
});

function VehiclePage() {
  const data = Route.useLoaderData();
  const { vehicle } = data;
  const whatsApp = enquiryWhatsAppHref(data.settings, vehicle.title);

  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const images = vehicle.images;
  const safeIndex = images.length > 0 ? activeIndex % images.length : 0;
  const activeImage = images[safeIndex] ?? null;

  useEffect(() => {
    setActiveIndex(0);
    setLightboxOpen(false);
  }, [vehicle.slug]);

  useEffect(() => {
    if (!lightboxOpen && images.length <= 1) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && lightboxOpen) {
        setLightboxOpen(false);
      } else if (event.key === "ArrowLeft" && images.length > 1) {
        setActiveIndex((i) => (i - 1 + images.length) % images.length);
      } else if (event.key === "ArrowRight" && images.length > 1) {
        setActiveIndex((i) => (i + 1) % images.length);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxOpen, images.length]);

  const specs = [
    ["Manufacturer", vehicle.manufacturer],
    ["Model", vehicle.model],
    ["Category", vehicle.category],
    ["Seats", vehicle.seats ? String(vehicle.seats) : null],
    ["Year", vehicle.modelYear ? String(vehicle.modelYear) : null],
    [
      "Transmission",
      vehicle.transmission === "automatic" ? "Automatic" : vehicle.transmission === "manual" ? "Manual" : null,
    ],
    ["Fuel", vehicle.fuel],
    ["Availability", availabilityLabel(vehicle.availability)],
    ["Daily rate", vehicle.dailyRateLabel ? `${vehicle.dailyRateLabel} per day` : null],
  ].filter((row): row is [string, string] => Boolean(row[1]));

  return (
    <SiteShell settings={data.settings}>
      <article className="mx-auto max-w-6xl px-5 py-10 sm:px-7 md:py-14">
        <div className="motion-enter">
          <Link
            to="/vehicles"
            className="inline-flex min-h-10 items-center gap-2 text-sm text-muted transition hover:text-ink"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Our cars</span>
          </Link>
        </div>

        <div className="mt-6 grid gap-10 lg:grid-cols-[1.2fr_0.8fr] lg:items-start">
          {/* Left column: Interactive multi-image gallery + description */}
          <div className="motion-enter min-w-0">
            {images.length === 0 ? (
              <div className="rounded-card border border-line bg-surface/60 p-8">
                <VehicleImageFrame
                  src={null}
                  alt={vehicle.title}
                  title={vehicle.title}
                  aspectClass="aspect-[16/10]"
                />
                <p className="mt-4 text-sm text-muted">Photos will be added here by the team.</p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="group relative overflow-hidden rounded-card border border-line bg-surface">
                  {activeImage?.url ? (
                    <div className="relative">
                      <img
                        key={activeImage.url}
                        src={activeImage.url}
                        alt={activeImage.alt || vehicle.title}
                        loading="eager"
                        referrerPolicy="no-referrer"
                        className="motion-fade aspect-[16/10] w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setLightboxOpen(true)}
                        aria-label={`View full size ${activeImage.alt || vehicle.title}`}
                        className="absolute right-3 top-3 inline-flex h-10 w-10 items-center justify-center rounded-control border border-line/80 bg-[#101214]/80 text-ink backdrop-blur transition hover:border-accent hover:bg-[#101214]"
                      >
                        <Expand size={16} aria-hidden="true" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex aspect-[16/10] items-center justify-center p-6 text-center">
                      <p className="text-sm text-muted">
                        A photo is on file ({activeImage?.alt}), but public image hosting is not configured.
                      </p>
                    </div>
                  )}

                  {images.length > 1 ? (
                    <>
                      <button
                        type="button"
                        onClick={() => setActiveIndex((i) => (i - 1 + images.length) % images.length)}
                        aria-label="Previous photo"
                        className="absolute left-3 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-control border border-line/80 bg-[#101214]/80 text-ink backdrop-blur transition hover:border-accent hover:bg-[#101214]"
                      >
                        <ChevronLeft size={18} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveIndex((i) => (i + 1) % images.length)}
                        aria-label="Next photo"
                        className="absolute right-3 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-control border border-line/80 bg-[#101214]/80 text-ink backdrop-blur transition hover:border-accent hover:bg-[#101214]"
                      >
                        <ChevronRight size={18} aria-hidden="true" />
                      </button>
                      <div className="absolute bottom-3 right-3 rounded-control border border-line/80 bg-[#101214]/80 px-2.5 py-1 text-xs tabular-nums text-[#d2d6dc] backdrop-blur">
                        {safeIndex + 1} / {images.length}
                      </div>
                    </>
                  ) : null}
                </div>

                {images.length > 1 ? (
                  <ul className="grid grid-cols-4 gap-2.5 sm:grid-cols-6">
                    {images.map((image, index) => {
                      const selected = index === safeIndex;
                      return (
                        <li key={`${image.sortOrder}-${image.alt}-${index}`}>
                          <button
                            type="button"
                            onClick={() => setActiveIndex(index)}
                            aria-label={`Photo ${index + 1}: ${image.alt || vehicle.title}`}
                            aria-current={selected ? "true" : undefined}
                            className={`block w-full overflow-hidden rounded-control border bg-surface transition-all duration-200 ${
                              selected
                                ? "border-accent ring-1 ring-accent"
                                : "border-line opacity-75 hover:border-muted hover:opacity-100"
                            }`}
                          >
                            {image.url ? (
                              <img
                                src={image.url}
                                alt={image.alt}
                                loading="lazy"
                                referrerPolicy="no-referrer"
                                className="aspect-[16/10] w-full object-cover"
                              />
                            ) : (
                              <span className="flex aspect-[16/10] items-center justify-center text-[11px] text-muted">
                                {index + 1}
                              </span>
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
              </div>
            )}

            {vehicle.description ? (
              <Reveal>
                <div className="mt-10 border-t border-line pt-8">
                  <div className="max-w-2xl whitespace-pre-wrap text-base leading-relaxed text-[#d2d6dc]">
                    {vehicle.description}
                  </div>
                </div>
              </Reveal>
            ) : null}

            <Reveal delayMs={60}>
              <div id="vehicle-enquiry" className="mt-10 scroll-mt-24">
                <EnquiryForm vehicleSlug={vehicle.slug} whatsAppHref={whatsApp} />
              </div>
            </Reveal>
          </div>

          {/* Right column: Contiguous sticky showroom panel */}
          <aside className="motion-enter-delay-1 lg:sticky lg:top-24">
            <div className="rounded-card border border-line bg-surface/90 p-6 sm:p-7">
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
                  {availabilityLabel(vehicle.availability)}
                </p>
                {vehicle.modelYear ? (
                  <span className="text-xs tabular-nums text-muted">{vehicle.modelYear}</span>
                ) : null}
              </div>

              <h1 className="mt-2 font-display text-3xl leading-tight text-ink sm:text-4xl">
                {vehicle.title}
              </h1>

              {vehicle.summary ? (
                <p className="mt-3 text-sm leading-relaxed text-muted">{vehicle.summary}</p>
              ) : null}

              <div className="mt-6 border-y border-line py-5">
                {vehicle.dailyRateLabel ? (
                  <div className="tabular-nums">
                    <p className="text-3xl font-semibold text-ink">{vehicle.dailyRateLabel}</p>
                    <p className="mt-1 text-xs text-muted">Daily rate · per day</p>
                  </div>
                ) : (
                  <p className="text-sm text-muted">Daily rate not published</p>
                )}
                <p className="mt-3 text-xs leading-relaxed text-muted">
                  Availability is entered by the team. It can change before anyone replies.
                </p>
                {vehicle.availabilityNote ? (
                  <p className="mt-2 text-sm text-[#d2d6dc]">{vehicle.availabilityNote}</p>
                ) : null}
              </div>

              <div className="mt-6 flex flex-col gap-3 sm:flex-row lg:flex-col">
                <a
                  href="#vehicle-enquiry"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-control bg-accent px-5 text-sm font-semibold text-accent-fg transition-all duration-200 hover:bg-white active:scale-[0.98]"
                >
                  <span>Send an enquiry</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </a>
                {whatsApp ? (
                  <a
                    href={whatsApp}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-12 items-center justify-center rounded-control border border-line bg-[#101214] px-5 text-sm font-medium text-ink transition hover:border-accent"
                  >
                    WhatsApp
                  </a>
                ) : null}
              </div>

              {specs.length > 0 ? (
                <dl className="mt-7 grid grid-cols-2 gap-x-4 gap-y-4 border-t border-line pt-6">
                  {specs.map(([label, value]) => (
                    <div key={label} className="border-b border-line/60 pb-3">
                      <dt className="text-xs text-muted">{label}</dt>
                      <dd className="mt-1 text-sm font-medium tabular-nums text-ink">{value}</dd>
                    </div>
                  ))}
                </dl>
              ) : null}
            </div>
          </aside>
        </div>
      </article>

      {/* Fullscreen Lightbox */}
      {lightboxOpen && activeImage?.url ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeImage.alt || vehicle.title}
          className="motion-fade fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#101214]/95 p-4 backdrop-blur-md"
          onClick={() => setLightboxOpen(false)}
        >
          <div className="flex w-full max-w-6xl items-center justify-between pb-3" onClick={(e) => e.stopPropagation()}>
            <p className="text-sm text-muted">
              {vehicle.title}
              {images.length > 1 ? ` · ${safeIndex + 1} / ${images.length}` : ""}
            </p>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Close photo"
              className="inline-flex h-11 w-11 items-center justify-center rounded-control border border-line bg-surface text-ink transition hover:border-accent"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          <div className="relative flex max-h-[82vh] w-full max-w-6xl items-center justify-center" onClick={(e) => e.stopPropagation()}>
            <img
              src={activeImage.url}
              alt={activeImage.alt || vehicle.title}
              referrerPolicy="no-referrer"
              className="max-h-[80vh] w-auto max-w-full rounded-card border border-line object-contain"
            />
            {images.length > 1 ? (
              <>
                <button
                  type="button"
                  onClick={() => setActiveIndex((i) => (i - 1 + images.length) % images.length)}
                  aria-label="Previous photo"
                  className="absolute left-3 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-control border border-line bg-[#101214]/85 text-ink hover:border-accent"
                >
                  <ChevronLeft size={20} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveIndex((i) => (i + 1) % images.length)}
                  aria-label="Next photo"
                  className="absolute right-3 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-control border border-line bg-[#101214]/85 text-ink hover:border-accent"
                >
                  <ChevronRight size={20} aria-hidden="true" />
                </button>
              </>
            ) : null}
          </div>
        </div>
      ) : null}
    </SiteShell>
  );
}

function VehicleMissing() {
  return (
    <SiteShell>
      <section className="mx-auto max-w-3xl px-5 py-20 sm:px-7">
        <h1 className="font-display text-4xl text-ink">This car is not listed</h1>
        <p className="mt-4 text-muted">It may be a draft, archived, or the link may be incorrect.</p>
        <p className="mt-6">
          <Link
            to="/vehicles"
            className="inline-flex h-11 items-center gap-2 rounded-control border border-line bg-surface px-5 text-sm font-medium text-ink transition hover:border-accent"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Back to our cars</span>
          </Link>
        </p>
      </section>
    </SiteShell>
  );
}
