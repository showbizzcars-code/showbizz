import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { ParallaxFrame, Reveal } from "@/components/site/motion";
import { SiteShell } from "@/components/site/shell";
import { SocialIconLinks } from "@/components/site/social-icons";
import { VehicleCard, VehicleImageFrame } from "@/components/site/vehicle-card";
import { BRAND_NAME, DEFAULT_DESCRIPTION } from "@/lib/showbizz/brand";
import { getHomeSnapshot, type PublicVehicleCard } from "@/lib/showbizz/content";
import { availabilityLabel, sameAs } from "@/lib/showbizz/present";
import { documentHead, metaDescription, rentalBusinessLd } from "@/lib/showbizz/seo";

export const Route = createFileRoute("/")({
  loader: () => getHomeSnapshot(),
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ title: BRAND_NAME }] };
    return documentHead({
      title: BRAND_NAME,
      description: metaDescription("", DEFAULT_DESCRIPTION),
      path: "/",
      jsonLd: rentalBusinessLd(loaderData.origin, {
        publicPhone: loaderData.settings.publicPhone,
        publicEmail: loaderData.settings.publicEmail,
        address: loaderData.settings.address,
        sameAs: sameAs(loaderData.settings),
      }),
    });
  },
  component: Home,
});

function HeroStudioFrame({
  vehicles,
}: {
  vehicles: PublicVehicleCard[];
}) {
  const showcased = vehicles.filter((v) => Boolean(v.coverImageUrl));
  const [activeIndex, setActiveIndex] = useState(0);

  if (showcased.length === 0) {
    return (
      <div className="relative flex min-h-[280px] flex-col justify-between overflow-hidden rounded-card border border-line bg-[#15181b] p-6 sm:min-h-[340px] sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 80% 60% at 50% 35%, rgba(217, 221, 226, 0.12), transparent 70%)",
          }}
        />
        <div className="relative flex items-center justify-between text-xs tracking-wider text-muted">
          <span>{BRAND_NAME}</span>
          <span className="tabular-nums">{vehicles.length > 0 ? `${vehicles.length} listed` : "Showroom"}</span>
        </div>

        {/* Sculptural automotive silhouette contour */}
        <div className="relative my-6 flex items-center justify-center">
          <svg
            viewBox="0 0 420 150"
            fill="none"
            className="w-full max-w-md text-accent/70"
            aria-hidden="true"
          >
            <path
              d="M28 104c18-10 42-15 62-22 25-9 54-36 96-41 44-5 92 2 132 23 24 12 48 16 74 23"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
            <path
              d="M114 78c18-15 44-24 72-25 32-1 64 7 92 23"
              stroke="currentColor"
              strokeOpacity="0.4"
              strokeWidth="1"
              strokeLinecap="round"
            />
            <circle cx="96" cy="112" r="21" stroke="currentColor" strokeWidth="1.2" strokeOpacity="0.65" />
            <circle cx="96" cy="112" r="9" stroke="currentColor" strokeWidth="1" strokeOpacity="0.35" />
            <circle cx="326" cy="112" r="21" stroke="currentColor" strokeWidth="1.2" strokeOpacity="0.65" />
            <circle cx="326" cy="112" r="9" stroke="currentColor" strokeWidth="1" strokeOpacity="0.35" />
            <line x1="16" y1="134" x2="404" y2="134" stroke="currentColor" strokeOpacity="0.2" strokeWidth="1" />
          </svg>
        </div>

        <div className="relative flex items-center justify-between gap-4 border-t border-line/80 pt-4 text-xs text-muted">
          <span>Check availability and daily rates</span>
          <Link to="/vehicles" className="inline-flex items-center gap-1 font-medium text-ink hover:text-accent">
            <span>Browse cars</span>
            <ArrowRight size={13} aria-hidden="true" />
          </Link>
        </div>
      </div>
    );
  }

  const safeIndex = activeIndex % showcased.length;
  const active = showcased[safeIndex];
  const makeModel = [active.manufacturer, active.model].filter(Boolean).join(" ");

  return (
    <div className="relative flex flex-col overflow-hidden rounded-card border border-line bg-[#15181b]">
      <Link
        to="/vehicles/$slug"
        params={{ slug: active.slug }}
        className="group relative block overflow-hidden bg-bg"
      >
        <VehicleImageFrame
          key={active.slug}
          src={active.coverImageUrl}
          alt={active.coverImageAlt || active.title}
          title={active.title}
          aspectClass="aspect-[16/11]"
          priority
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#101214]/90 via-[#101214]/35 to-transparent"
        />
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5">
          <div>
            <p className="text-xs text-[#c8cdd3]">{availabilityLabel(active.availability)}</p>
            <p className="mt-1 font-display text-2xl text-ink">{active.title}</p>
            {makeModel ? <p className="mt-0.5 text-xs text-muted">{makeModel}</p> : null}
          </div>
          {active.dailyRateLabel ? (
            <p className="shrink-0 text-right text-sm font-semibold tabular-nums text-ink">
              {active.dailyRateLabel}
              <span className="block text-[11px] font-normal text-muted">per day</span>
            </p>
          ) : null}
        </div>
      </Link>

      {showcased.length > 1 ? (
        <div className="flex items-center justify-between border-t border-line bg-[#14171a] px-4 py-2.5">
          <div className="flex items-center gap-1.5">
            {showcased.map((car, index) => (
              <button
                key={car.slug}
                type="button"
                aria-label={`Preview ${car.title}`}
                onClick={() => setActiveIndex(index)}
                className={`h-1.5 rounded-full transition-all duration-200 ${
                  index === safeIndex ? "w-6 bg-accent" : "w-2 bg-line hover:bg-muted"
                }`}
              />
            ))}
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Previous car preview"
              onClick={() => setActiveIndex((i) => (i - 1 + showcased.length) % showcased.length)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-control border border-line text-muted transition hover:border-muted hover:text-ink"
            >
              <ChevronLeft size={15} aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Next car preview"
              onClick={() => setActiveIndex((i) => (i + 1) % showcased.length)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-control border border-line text-muted transition hover:border-muted hover:text-ink"
            >
              <ChevronRight size={15} aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Home() {
  const data = Route.useLoaderData();
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <SiteShell settings={data.settings}>
      {/* 1. CINEMATIC SPLIT HERO */}
      <section className="relative overflow-hidden border-b border-line bg-[#101214]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-70"
          style={{
            background:
              "radial-gradient(circle at 18% 12%, rgba(217, 221, 226, 0.08), transparent 45%), radial-gradient(circle at 85% 75%, rgba(217, 221, 226, 0.05), transparent 50%)",
          }}
        />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-5 py-14 sm:px-7 md:py-20 lg:grid-cols-[1.1fr_0.9fr] lg:gap-12 lg:py-24">
          <div className="motion-enter">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#c0c5cb]">{BRAND_NAME}</p>
            <h1 className="mt-4 max-w-2xl font-display text-[clamp(2.35rem,4.6vw,4.1rem)] leading-[1.08] text-ink">
              Find a car for your next journey.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
              Browse our cars, check the details, and send an enquiry. Our team will confirm availability
              and price with you. An enquiry does not book a car or take payment on this website.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                to="/vehicles"
                className="group inline-flex h-12 items-center gap-2 rounded-control bg-accent px-6 text-sm font-semibold text-accent-fg transition-all duration-200 hover:bg-white active:scale-[0.98]"
              >
                <span>Browse cars</span>
                <ArrowRight
                  size={16}
                  strokeWidth={1.85}
                  className="transition-transform duration-200 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
              <Link
                to="/contact"
                className="inline-flex h-12 items-center rounded-control border border-line bg-surface/80 px-6 text-sm font-medium text-ink transition-all duration-200 hover:border-muted hover:bg-surface active:scale-[0.98]"
              >
                Send an enquiry
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4 border-t border-line/70 pt-6 text-sm">
              <span className="text-xs font-medium uppercase tracking-[0.14em] text-muted">Follow us:</span>
              <SocialIconLinks settings={data.settings} size="sm" />
            </div>
          </div>

          <ParallaxFrame className="motion-enter-delay-1">
            <HeroStudioFrame vehicles={data.vehicles} />
          </ParallaxFrame>
        </div>
      </section>

      {/* 2. LUXURY FLEET SHOWCASE */}
      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-7 md:py-20">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
            <div>
              <h2 className="font-display text-3xl text-ink sm:text-4xl">Cars</h2>
            </div>
            <Link
              to="/vehicles"
              className="group inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-accent transition hover:text-white"
            >
              <span>View all cars</span>
              <ArrowRight
                size={15}
                className="transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>
        </Reveal>

        {data.vehicles.length === 0 ? (
          <Reveal delayMs={60}>
            <div className="mt-8 rounded-card border border-line bg-surface/50 p-8">
              <p className="max-w-2xl text-muted">
                No cars are listed yet. The team will add car photos, details, availability, and daily prices here.
              </p>
            </div>
          </Reveal>
        ) : (
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {data.vehicles.map((vehicle, index) => (
              <Reveal
                key={vehicle.slug}
                delayMs={Math.min(index * 70, 280)}
                className={index === 0 && data.vehicles.length >= 3 ? "md:col-span-2 lg:col-span-2" : ""}
              >
                <VehicleCard
                  vehicle={vehicle}
                  featured={index === 0 && data.vehicles.length >= 3}
                />
              </Reveal>
            ))}
          </div>
        )}
      </section>

      {/* 3. EDITORIAL 3-STEP EXPERIENCE */}
      <section className="border-y border-line bg-[#15181b]">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-7 md:py-20">
          <div className="grid gap-6 md:grid-cols-3 md:gap-8">
            {[
              ["01", "Browse cars", "Check the car details and choose what suits your journey."],
              ["02", "Send an enquiry", "Share your name, phone number, and travel dates."],
              ["03", "Confirm with our team", "Our team will reply and confirm availability and price."],
            ].map(([step, title, body], index) => (
              <Reveal key={step} delayMs={index * 70}>
                <div className="h-full border-t border-line pt-6 transition-colors duration-200 hover:border-accent/60">
                  <p className="text-xs font-semibold tracking-[0.2em] tabular-nums text-muted">{step}</p>
                  <h2 className="mt-3 font-display text-2xl text-ink">{title}</h2>
                  <p className="mt-2.5 text-sm leading-relaxed text-muted">{body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 4. LUXURY CAR SUBSCRIPTION & MONTHLY RENTALS */}
      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-7 md:py-20">
        <Reveal>
          <div className="grid gap-10 border-b border-line pb-12 lg:grid-cols-[1.05fr_0.95fr] lg:items-start lg:gap-12">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">
                Luxury Car Subscription
              </p>
              <h2 className="mt-3 font-display text-3xl text-ink sm:text-4xl">
                Drive a luxury car monthly without long-term ownership lock-in.
              </h2>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-muted">
                Designed for founders, corporate executives, and discerning drivers, monthly rental
                subscriptions provide predictable multi-month access to vetted vehicles without loan
                down payments, depreciation exposure, or resale friction.
              </p>

              <div className="mt-7 grid gap-4 sm:grid-cols-2">
                {[
                  {
                    title: "Predictable Monthly Structure",
                    copy: "Consolidated monthly access tailored for business, executive, and extended city requirements.",
                  },
                  {
                    title: "Zero Ownership Friction",
                    copy: "Avoid multi-year financing commitments, registration overhead, and long-term depreciation risk.",
                  },
                  {
                    title: "Concierge Flexibility",
                    copy: "Discuss monthly tenure extensions, chauffeur or self-drive suitability, and vehicle transitions.",
                  },
                  {
                    title: "Curated Executive Fleet",
                    copy: "Matched manually by our desk based on vehicle category, availability, and intended driving schedule.",
                  },
                ].map((item) => (
                  <div key={item.title} className="rounded-card border border-line bg-surface/70 p-4">
                    <h3 className="font-display text-lg text-ink">{item.title}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted">{item.copy}</p>
                  </div>
                ))}
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link
                  to="/contact"
                  search={{ topic: "subscription" }}
                  className="group inline-flex h-11 items-center gap-2 rounded-control bg-accent px-5 text-sm font-semibold text-accent-fg transition-all duration-200 hover:bg-white active:scale-[0.98]"
                >
                  <span>Send subscription enquiry</span>
                  <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
                <Link
                  to="/vehicles"
                  className="inline-flex h-11 items-center rounded-control border border-line bg-surface/80 px-5 text-sm font-medium text-ink transition hover:border-muted"
                >
                  Explore available cars
                </Link>
              </div>
            </div>

            <div className="space-y-6 rounded-card border border-line bg-[#15181b] p-6 sm:p-7">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
                  How Rental Subscription Works
                </p>
                <ol className="mt-4 space-y-4">
                  {[
                    [
                      "01",
                      "Share preference & monthly tenure",
                      "Tell our team your preferred vehicle class, expected duration, and monthly travel requirements.",
                    ],
                    [
                      "02",
                      "Review tailored quote & terms",
                      "Receive confirmed availability, monthly rental pricing in INR (₹), security deposit, and kilometer limits.",
                    ],
                    [
                      "03",
                      "Complete verification & contract",
                      "Sign the formal subscription agreement and complete KYC verification before handover.",
                    ],
                  ].map(([num, title, desc]) => (
                    <li key={num} className="flex gap-4 border-t border-line/80 pt-3.5 first:border-t-0 first:pt-0">
                      <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-muted">{num}</span>
                      <div>
                        <h3 className="font-display text-lg text-ink">{title}</h3>
                        <p className="mt-1 text-xs leading-relaxed text-muted">{desc}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="border-t border-line pt-5">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
                  Inclusions & Contractual Terms
                </p>
                <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#c8cdd3]">
                  <li>· Scheduled routine servicing and preventive maintenance coordination per agreement.</li>
                  <li>· Valid vehicle insurance framework and roadside assistance coverage terms defined in writing.</li>
                  <li>· Clear monthly kilometer allowances, excess-usage rates, refundable security deposit, and permitted territory terms.</li>
                  <li>· Website enquiries do not confirm a subscription or process payments prior to staff verification.</li>
                </ul>
              </div>
            </div>
          </div>
        </Reveal>

        {/* HOST YOUR CAR & PARTNERSHIPS BAND */}
        <Reveal delayMs={70}>
          <div className="mt-12 grid gap-6 rounded-card border border-line bg-surface/75 p-6 sm:p-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">
                Own a Luxury Car or Exploring Partnerships?
              </p>
              <h2 className="mt-2 font-display text-2xl text-ink sm:text-3xl">
                Host your car or collaborate with {BRAND_NAME}.
              </h2>
              <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-muted">
                Submit your vehicle details and photos for manual staff evaluation, or explore revenue-sharing,
                fixed-rental, and creative production collaborations.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 lg:justify-end">
              <Link
                to="/host-my-car"
                className="group inline-flex h-11 items-center gap-2 rounded-control bg-accent px-5 text-sm font-semibold text-accent-fg transition hover:bg-white"
              >
                <span>Host my car</span>
                <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
              <Link
                to="/collaborate"
                className="inline-flex h-11 items-center rounded-control border border-line bg-[#101214] px-5 text-sm font-medium text-ink transition hover:border-muted"
              >
                Collaborate
              </Link>
            </div>
          </div>
        </Reveal>
      </section>

      {/* 5. CLIENT VOICES & QUESTIONS */}
      <section className="mx-auto max-w-6xl px-5 pb-16 sm:px-7 md:pb-20">
        <div className="grid gap-12 lg:grid-cols-2 lg:gap-14">
          <Reveal>
            <div>
              <div className="flex items-baseline justify-between gap-4 border-b border-line pb-4">
                <h2 className="font-display text-3xl text-ink">Customer reviews</h2>
                <Link to="/testimonials" className="text-xs font-medium text-muted underline-offset-4 hover:text-ink hover:underline">
                  Testimonials
                </Link>
              </div>
              {data.testimonials.length === 0 ? (
                <p className="mt-6 text-muted">Customer reviews will appear here when added by the team.</p>
              ) : (
                <ul className="mt-6 space-y-4">
                  {data.testimonials.map((item) => (
                    <li
                      key={`${item.authorName}-${item.quote}`}
                      className="rounded-card border border-line bg-surface/80 p-5 transition-colors duration-200 hover:border-muted/50"
                    >
                      <blockquote>
                        <p className="text-base leading-relaxed text-ink">“{item.quote}”</p>
                        <footer className="mt-4 text-xs tracking-wide text-muted">
                          {item.authorName}
                          {item.attribution ? ` · ${item.attribution}` : ""}
                        </footer>
                      </blockquote>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Reveal>

          <Reveal delayMs={80}>
            <div>
              <div className="flex items-baseline justify-between gap-4 border-b border-line pb-4">
                <h2 className="font-display text-3xl text-ink">Questions</h2>
                <Link
                  to="/faq"
                  className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:text-white"
                >
                  <span>View all questions</span>
                  <ArrowRight size={13} aria-hidden="true" />
                </Link>
              </div>
              {data.faqs.length === 0 ? (
                <p className="mt-6 text-muted">Answers to common questions will appear here when added.</p>
              ) : (
                <ul className="mt-6 divide-y divide-line border-b border-line">
                  {data.faqs.map((faq, index) => {
                    const isOpen = openFaq === index;
                    return (
                      <li key={faq.question}>
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          onClick={() => setOpenFaq(isOpen ? null : index)}
                          className="flex w-full items-center justify-between gap-4 py-4 text-left transition-colors hover:text-accent"
                        >
                          <h3 className="font-display text-xl text-ink">{faq.question}</h3>
                          <ChevronDown
                            size={18}
                            className={`shrink-0 text-muted transition-transform duration-200 ${
                              isOpen ? "rotate-180 text-accent" : ""
                            }`}
                            aria-hidden="true"
                          />
                        </button>
                        <div
                          className={`grid transition-[grid-template-rows,opacity] duration-250 ease-out ${
                            isOpen ? "grid-rows-[1fr] pb-4 opacity-100" : "grid-rows-[0fr] opacity-0"
                          }`}
                        >
                          <div className="overflow-hidden">
                            <p className="text-sm leading-relaxed text-muted">{faq.answer}</p>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </Reveal>
        </div>
      </section>
    </SiteShell>
  );
}
