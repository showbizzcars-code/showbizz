import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { HostCarEnquiryForm } from "@/components/site/host-car-enquiry-form";
import { Reveal } from "@/components/site/motion";
import { SiteShell } from "@/components/site/shell";
import { BRAND_NAME, DEFAULT_DESCRIPTION } from "@/lib/showbizz/brand";
import { getHostMyCarPage } from "@/lib/showbizz/content";
import { hostCarWhatsAppHref } from "@/lib/showbizz/present";
import { documentHead, metaDescription } from "@/lib/showbizz/seo";

const ONBOARDING_STEPS = [
  {
    step: "01",
    title: "Submit details & photos",
    body: "Share your car’s make, model, year, transmission, fuel type, odometer reading, registration state, and exterior/interior photos.",
  },
  {
    step: "02",
    title: "Condition & demand review",
    body: "Our team reviews suitability, physical condition, documentation, and corporate or media rental demand before discussing commercials.",
  },
  {
    step: "03",
    title: "Agreement & terms",
    body: "Rental duration, permitted usage, insurance scope, maintenance responsibilities, and monthly payout terms are agreed in writing.",
  },
  {
    step: "04",
    title: "Staff-approved onboarding",
    body: "Vehicles are never auto-published from this form. Only approved vehicles with signed agreements enter the active Showbizz Cars fleet.",
  },
] as const;

export const Route = createFileRoute("/host-my-car")({
  loader: () => getHostMyCarPage(),
  head: () =>
    documentHead({
      title: "Host my car",
      description: metaDescription(
        "Submit your luxury or specialty car to Showbizz Cars for staff evaluation, terms review, and managed rental onboarding.",
        DEFAULT_DESCRIPTION,
      ),
      path: "/host-my-car",
    }),
  component: HostMyCarPage,
});

function HostMyCarPage() {
  const data = Route.useLoaderData();

  return (
    <SiteShell settings={data.settings}>
      <section className="border-b border-line bg-[#101214]">
        <div className="mx-auto max-w-6xl px-5 py-14 sm:px-7 md:py-20">
          <div className="motion-enter max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#c0c5cb]">
              Vehicle Owner Onboarding
            </p>
            <h1 className="mt-4 font-display text-[clamp(2.25rem,4.2vw,3.75rem)] leading-[1.08] text-ink">
              Host your luxury car with {BRAND_NAME}.
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted sm:text-lg">
              Turn idle periods on your premium or specialty vehicle into a structured rental conversation
              for executive demand, long-term bookings, and vetted production placements. Every submission is
              manually reviewed by our team before any agreement is signed or listing is published.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-4 text-sm">
              <Link
                to="/collaborate"
                className="group inline-flex items-center gap-1.5 font-medium text-accent transition hover:text-white"
              >
                <span>Exploring a fleet purchase partnership? Visit Collaborate</span>
                <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-line bg-[#15181b]">
        <div className="mx-auto max-w-6xl px-5 py-14 sm:px-7 md:py-16">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {ONBOARDING_STEPS.map((item, idx) => (
              <Reveal key={item.step} delayMs={idx * 55}>
                <div className="h-full border-t border-line pt-5">
                  <p className="text-xs font-semibold tracking-[0.2em] tabular-nums text-muted">{item.step}</p>
                  <h2 className="mt-2.5 font-display text-xl text-ink">{item.title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{item.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-5 py-14 sm:px-7 md:py-20">
        <Reveal>
          <HostCarEnquiryForm
            whatsAppHrefBuilder={(carLabel) => hostCarWhatsAppHref(data.settings, carLabel)}
          />
        </Reveal>

        <div className="mt-6 rounded-card border border-line bg-[#15181b] p-5 text-xs leading-relaxed text-muted">
          <p className="font-semibold uppercase tracking-[0.14em] text-[#c8cdd3]">
            Review & Contractual Notice
          </p>
          <p className="mt-2">
            Submitting this form saves your car specifications and photos strictly for internal evaluation by{" "}
            {BRAND_NAME}. Approval, rental rates, deposits, insurance coverage, and permitted use are determined
            exclusively through physical verification and a mutually executed agreement.
          </p>
        </div>
      </section>
    </SiteShell>
  );
}
