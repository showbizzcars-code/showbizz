import { createFileRoute } from "@tanstack/react-router";
import { HostCarEnquiryForm } from "@/components/site/host-car-enquiry-form";
import { Reveal } from "@/components/site/motion";
import { SiteShell } from "@/components/site/shell";
import { BRAND_NAME, DEFAULT_DESCRIPTION } from "@/lib/showbizz/brand";
import { getHostMyCarPage } from "@/lib/showbizz/content";
import { hostCarWhatsAppHref } from "@/lib/showbizz/present";
import { documentHead, metaDescription } from "@/lib/showbizz/seo";

const HOST_BENEFITS = [
  "Fixed monthly rental",
  "Zero business expenses on your side.",
  "No maintenance on your side.",
  "No fuel / EV charging expense on your side.",
  "No business liability on your side.",
  "One year extendable legal agreement.",
  "Fixed payout all year round.",
  "Single hand usage for long term contracts with 3000 kms per month run limit.",
  "Use your own car or standby car during your emergency travel (subjected to availability).",
  "Easy exit policy with notice period.",
  "Shared GPS credentials to monitor.",
  "Stand by cars available for your personal use during emergency OR use your own car in case of availability. (Subjected to availability)",
  "Rental starts from the very next day you drop your car for business.",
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
        <div className="mx-auto max-w-5xl px-5 pb-7 pt-9 sm:px-7 md:pb-10 md:pt-12">
          <div className="motion-enter">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#c0c5cb]">
              Host your car with {BRAND_NAME}
            </p>
            <h1 className="mt-3 font-display text-[clamp(2.1rem,4.2vw,3.5rem)] leading-[1.1] text-ink">
              Why to host your car?
            </h1>
            <div className="mt-6 grid gap-x-9 gap-y-3 sm:grid-cols-2" aria-label="Benefits of hosting your car">
              {HOST_BENEFITS.map((benefit) => (
                <div key={benefit} className="flex items-start gap-3">
                  <span aria-hidden="true" className="mt-0.5 shrink-0 text-lg leading-6">👉</span>
                  <p className="text-sm leading-6 text-[#d5d9df] sm:text-base">{benefit}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-5 pb-10 pt-6 sm:px-7 md:pb-16 md:pt-8">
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
