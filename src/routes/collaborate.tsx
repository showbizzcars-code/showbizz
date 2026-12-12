import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { ParallaxFrame, Reveal } from "@/components/site/motion";
import {
  CarBusinessEnquiryForm,
  CreativeCollaborationEnquiryForm,
} from "@/components/site/partnership-enquiry-forms";
import { PromoMotionFrame } from "@/components/site/promo-motion-frame";
import { SiteShell } from "@/components/site/shell";
import { BRAND_NAME, DEFAULT_DESCRIPTION } from "@/lib/showbizz/brand";
import { getCollaboratePage } from "@/lib/showbizz/content";
import { collaborateWhatsAppHref } from "@/lib/showbizz/present";
import { documentHead, metaDescription } from "@/lib/showbizz/seo";

const BUSINESS_TOPICS = [
  {
    number: "01",
    title: "Car Business Partnership",
    summary:
      "Partner with Showbizz Cars if you own or are considering acquiring a premium or luxury vehicle tailored for structured corporate, founder, and media rental demand.",
  },
  {
    number: "02",
    title: "Revenue Sharing",
    summary:
      "Explore revenue-sharing arrangements where gross rental earnings, allowable operating expenses, deductions, and partner payout schedules are detailed transparently before onboarding.",
  },
  {
    number: "03",
    title: "Fixed Rental",
    summary:
      "Discuss fixed monthly rental structures for qualifying vehicles where predictable terms, tenure, usage boundaries, and maintenance duties are defined under a formal contract.",
  },
  {
    number: "04",
    title: "Business Guidance",
    summary:
      "Consult with our team on vehicle selection, spec positioning, market demand fit, and deployment considerations before making an acquisition decision.",
  },
] as const;

const CREATIVE_TOPICS = [
  {
    number: "05",
    title: "Content Collaboration",
    summary:
      "Co-create distinctive automotive storytelling with curated access to luxury, performance, and cinema-ready vehicles from the Showbizz Cars network.",
  },
  {
    number: "06",
    title: "Creators and Influencers",
    summary:
      "Collaborate on high-craft photography, video reels, and editorial features designed for established automotive, lifestyle, and design creators.",
  },
  {
    number: "07",
    title: "Film and Production Partnerships",
    summary:
      "Coordinate feature film, OTT series, commercial ad, and music video vehicle deployments with scheduled call times and production logistics.",
  },
  {
    number: "08",
    title: "Brand and Agency Collaborations",
    summary:
      "Pair luxury vehicles with campaign launches, executive roadshows, editorial lookbooks, and partner brand storytelling.",
  },
  {
    number: "09",
    title: "Events and Experiences",
    summary:
      "Plan curated automotive showcases, private unveilings, VIP hospitality arrivals, and bespoke mobility experiences.",
  },
] as const;

const PROMO_STATEMENTS = [
  "Position a qualifying luxury vehicle inside an established corporate, executive, and media production network.",
  "Compare revenue-sharing and fixed-rental models openly before deciding how your automotive asset operates.",
  "Receive grounded guidance on vehicle demand profiles, specifications, and upkeep expectations prior to purchase.",
  "Access curated fleet support for cinema, OTT productions, music videos, commercial campaigns, and photography.",
  "Work directly with one coordination desk for scheduling, vehicle prep, delivery timing, and shoot requirements.",
  "Build mutually structured brand activations and creator showcases without generic agency middlemen.",
  "Every fleet partnership and creative collaboration is reviewed manually on merits, vehicle suitability, and availability.",
  "No financial returns, payout amounts, or vehicle allocations are guaranteed or implied prior to a signed written agreement.",
] as const;

export const Route = createFileRoute("/collaborate")({
  loader: () => getCollaboratePage(),
  head: () =>
    documentHead({
      title: "Collaborate",
      description: metaDescription(
        "Explore Car Business Partnerships, Revenue Sharing, Fixed Rental, Business Guidance, and Creative & Production Collaborations with Showbizz Cars.",
        DEFAULT_DESCRIPTION,
      ),
      path: "/collaborate",
    }),
  component: CollaboratePage,
});

function CollaboratePage() {
  const data = Route.useLoaderData();
  const businessWhatsApp = collaborateWhatsAppHref(data.settings, "car_business_partnership");
  const creativeWhatsApp = collaborateWhatsAppHref(data.settings, "creative_collaboration");
  const fleetStatements = PROMO_STATEMENTS.slice(0, 4);
  const creativeStatements = PROMO_STATEMENTS.slice(4);

  return (
    <SiteShell settings={data.settings}>
      {/* 1. EDITORIAL HERO + FEATURED MOTION SHOWCASE */}
      <section className="relative overflow-hidden border-b border-line bg-[#101214]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-65"
          style={{
            background:
              "radial-gradient(circle at 16% 14%, rgba(217, 221, 226, 0.08), transparent 45%), radial-gradient(circle at 86% 78%, rgba(217, 221, 226, 0.05), transparent 52%)",
          }}
        />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-5 py-14 sm:px-7 md:py-20 lg:grid-cols-[1.02fr_0.98fr] lg:gap-12">
          <div className="motion-enter">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#c0c5cb]">
              Partnerships & Collaborations
            </p>
            <h1 className="mt-4 max-w-2xl font-display text-[clamp(2.25rem,4.2vw,3.75rem)] leading-[1.08] text-ink">
              Collaborate with {BRAND_NAME}.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
              Two clear pathways: structured Car Business Partnerships for automotive asset deployment,
              and Creative Collaborations for creators, film productions, brands, agencies, and events.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <a
                href="#car-business-enquiry"
                className="inline-flex h-11 items-center gap-2 rounded-control bg-accent px-5 text-sm font-semibold text-accent-fg transition hover:bg-white active:scale-[0.98]"
              >
                <span>Car Business Enquiry</span>
                <ArrowRight size={15} aria-hidden="true" />
              </a>
              <a
                href="#creative-collaboration-enquiry"
                className="inline-flex h-11 items-center rounded-control border border-line bg-surface/80 px-5 text-sm font-medium text-ink transition hover:border-muted hover:bg-surface"
              >
                Creative Collaboration Enquiry
              </a>
            </div>
          </div>

          <ParallaxFrame className="motion-enter-delay-1 mx-auto w-full max-w-[380px]">
            <PromoMotionFrame
              src="/VID-20261122-WA0001.mp4"
              label="Showbizz Cars Buy Attach Earn fixed rental partnership video"
              caption="Showbizz Cars · Client Partnership Briefing"
              aspectClass="aspect-[478/850]"
              priority
              secondaryAction={
                <Link
                  to="/host-my-car"
                  className="font-medium text-ink underline decoration-line underline-offset-4 transition hover:text-accent hover:decoration-accent"
                >
                  Already own a car? Host my car
                </Link>
              }
            />
          </ParallaxFrame>
        </div>
      </section>

      {/* 2. TRACK A: CAR BUSINESS PARTNERSHIP (01–04) */}
      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-7 md:py-20">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">Track 01 · Asset & Fleet</p>
              <h2 className="mt-2 font-display text-3xl text-ink sm:text-4xl">
                Car Business Partnership Models
              </h2>
            </div>
            <a
              href="#car-business-enquiry"
              className="group inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-accent transition hover:text-white"
            >
              <span>Propose a partnership</span>
              <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </a>
          </div>
        </Reveal>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {BUSINESS_TOPICS.map((item, idx) => (
            <Reveal key={item.number} delayMs={idx * 60}>
              <article className="h-full rounded-card border border-line bg-surface/75 p-6 transition-colors duration-200 hover:border-muted/50">
                <p className="text-xs font-semibold tracking-[0.2em] tabular-nums text-muted">{item.number}</p>
                <h3 className="mt-3 font-display text-2xl text-ink">{item.title}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-muted">{item.summary}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      {/* 3. TRACK B: CONTENT & EXPERIENCES (05–09) */}
      <section className="border-y border-line bg-[#15181b]">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-7 md:py-20">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">
                  Track 02 · Content & Creativity
                </p>
                <h2 className="mt-2 font-display text-3xl text-ink sm:text-4xl">
                  Creative & Production Collaborations
                </h2>
              </div>
              <a
                href="#creative-collaboration-enquiry"
                className="group inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-accent transition hover:text-white"
              >
                <span>Submit a creative pitch</span>
                <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </a>
            </div>
          </Reveal>

          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {CREATIVE_TOPICS.map((item, idx) => (
              <Reveal key={item.number} delayMs={Math.min(idx * 55, 220)}>
                <article className="h-full border-t border-line pt-5 transition-colors duration-200 hover:border-accent/60">
                  <p className="text-xs font-semibold tracking-[0.2em] tabular-nums text-muted">{item.number}</p>
                  <h3 className="mt-2.5 font-display text-2xl text-ink">{item.title}</h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-muted">{item.summary}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 4. LUXURY MOTION SHOWCASES, PROMOTIONAL STATEMENTS & DISCLAIMERS */}
      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-7 md:py-20">
        <Reveal>
          <div className="border-b border-line pb-5">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">Motion Showcase & Terms</p>
            <h2 className="mt-2 font-display text-3xl text-ink sm:text-4xl">
              Partnership Showcase & Key Considerations
            </h2>
          </div>
        </Reveal>

        <div className="mt-10 space-y-14">
          {/* Showcase 02 paired beside Asset & Fleet promotional statements */}
          <div className="grid items-center gap-8 lg:grid-cols-[1.08fr_0.92fr] lg:gap-12">
            <Reveal>
              <PromoMotionFrame
                src="/collaboration-promo-02.mp4"
                label="Showbizz Cars fleet partnership animated showcase"
                caption="Fleet Collaboration Showcase · Asset & Production Deployments"
              />
            </Reveal>

            <Reveal delayMs={70}>
              <div className="space-y-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
                  Fleet & Acquisition Positioning
                </p>
                <ol className="divide-y divide-line border-y border-line">
                  {fleetStatements.map((statement, index) => (
                    <li
                      key={statement}
                      className="flex gap-4 py-4 text-sm leading-relaxed text-[#d2d6dc] transition-colors duration-200 hover:text-ink"
                    >
                      <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-muted">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span>{statement}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </Reveal>
          </div>

          {/* Showcase 03 paired beside Creative & Production promotional statements */}
          <div className="grid items-center gap-8 lg:grid-cols-[0.92fr_1.08fr] lg:gap-12">
            <Reveal className="lg:order-2">
              <PromoMotionFrame
                src="/collaboration-promo-03.mp4"
                label="Showbizz Cars creative and events animated showcase"
                caption="Creative & Events Showcase · Campaigns & Filmmaking Support"
              />
            </Reveal>

            <Reveal delayMs={70} className="lg:order-1">
              <div className="space-y-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
                  Production, Brand & Governance Standards
                </p>
                <ol className="divide-y divide-line border-y border-line">
                  {creativeStatements.map((statement, index) => (
                    <li
                      key={statement}
                      className="flex gap-4 py-4 text-sm leading-relaxed text-[#d2d6dc] transition-colors duration-200 hover:text-ink"
                    >
                      <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-muted">
                        {String(index + 5).padStart(2, "0")}
                      </span>
                      <span>{statement}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </Reveal>
          </div>
        </div>

        <Reveal delayMs={100}>
          <div className="mt-12 rounded-card border border-line bg-[#15181b] p-5 text-xs leading-relaxed text-muted sm:p-6">
            <p className="font-semibold uppercase tracking-[0.14em] text-[#c8cdd3]">
              Important Partnership & Earnings Disclaimer
            </p>
            <p className="mt-2">
              Nothing on this page guarantees rental income, asset appreciation, fixed payouts, or partnership approval.
              Revenue-sharing formulas, fixed rental terms, insurance allocation, routine maintenance responsibilities,
              usage restrictions, and contract durations are agreed individually in writing after vehicle inspection and
              commercial review by {BRAND_NAME}.
            </p>
          </div>
        </Reveal>
      </section>

      {/* 5. DUAL DISTINCT ENQUIRY FORMS */}
      <section className="border-t border-line bg-[#121518]">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-7 md:py-20">
          <Reveal>
            <div className="mb-8 border-b border-line pb-5">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">Direct Submissions</p>
              <h2 className="mt-2 font-display text-3xl text-ink sm:text-4xl">
                Send a Partnership or Collaboration Enquiry
              </h2>
            </div>
          </Reveal>
          <div className="grid gap-8 lg:grid-cols-2 lg:items-start">
            <CarBusinessEnquiryForm whatsAppHref={businessWhatsApp} />
            <CreativeCollaborationEnquiryForm whatsAppHref={creativeWhatsApp} />
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
