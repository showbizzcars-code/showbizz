import { createFileRoute } from "@tanstack/react-router";
import { CalendarDays, Coins, Wrench, Fuel, ShieldCheck, FileSignature, Repeat2, Gauge, DoorOpen, MapPinned, CarFront, Clock3 } from "lucide-react";
import { HostCarEnquiryForm } from "@/components/site/host-car-enquiry-form";
import { Reveal } from "@/components/site/motion";
import { SiteShell } from "@/components/site/shell";
import { BRAND_NAME, DEFAULT_DESCRIPTION } from "@/lib/showbizz/brand";
import { getHostMyCarPage } from "@/lib/showbizz/content";
import { hostCarWhatsAppHref } from "@/lib/showbizz/present";
import { documentHead, metaDescription } from "@/lib/showbizz/seo";

const HOST_BENEFITS = [
  { text: "Fixed monthly rental", icon: CalendarDays },
  { text: "Zero business expenses on your side.", icon: Coins },
  { text: "No maintenance on your side.", icon: Wrench },
  { text: "No fuel / EV charging expense on your side.", icon: Fuel },
  { text: "No business liability on your side.", icon: ShieldCheck },
  { text: "One year extendable legal agreement.", icon: FileSignature },
  { text: "Fixed payout all year round.", icon: Repeat2 },
  { text: "Single hand usage for long term contracts with 3000 kms per month run limit.", icon: Gauge },
  { text: "Easy exit policy with notice period.", icon: DoorOpen },
  { text: "Shared GPS credentials to monitor.", icon: MapPinned },
  { text: "Stand by cars available for your personal use during emergency OR use your own car in case of availability. (Subjected to availability)", icon: CarFront },
  { text: "Rental starts from the very next day you drop your car for business.", icon: Clock3 },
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
              Your car deserves to earn, not just sit parked.
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-[#d5d9df] sm:text-lg">
              Explore a managed rental arrangement for your car with Showbizz Cars. Tell us about
              your vehicle, and our team can review its details and discuss suitable terms with you.
            </p>
            <div className="mt-6 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
              <a href="#host-car-form" className="inline-flex min-h-12 items-center justify-center rounded-control bg-accent px-6 text-sm font-semibold text-accent-fg transition hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
                Check my car's eligibility <span className="ml-2" aria-hidden="true">→</span>
              </a>
              <span className="text-sm text-[#c0c5cb]">No commitment to host until terms are agreed.</span>
            </div>
            <div className="mt-8 border-t border-white/10 pt-7">
              <h2 className="font-display text-xl text-ink sm:text-2xl">What hosting could offer you</h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-[#c0c5cb]">
                Here are the benefits described in our hosting programme. Exact eligibility, payments,
                responsibilities and conditions are confirmed after vehicle review and agreement.
              </p>
            </div>
            <div className="mt-5 grid gap-x-9 gap-y-3 sm:grid-cols-2" aria-label="Benefits of hosting your car">
              {HOST_BENEFITS.map((benefit) => (
                <div key={benefit.text} className="group flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.035] px-3.5 py-3 transition-colors duration-200 hover:border-[#c7a46a]/40 hover:bg-white/[0.06]">
                  <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#c7a46a]/30 bg-[#c7a46a]/10 text-[#e0bd83]">
                    <benefit.icon size={19} strokeWidth={1.8} />
                  </span>
                  <p className="pt-1 text-sm leading-6 text-[#d5d9df] sm:text-base">{benefit.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="host-car-form" className="mx-auto max-w-5xl scroll-mt-20 px-5 pb-10 pt-6 sm:px-7 md:pb-16 md:pt-8">
        <div className="mb-5 grid gap-3 rounded-card border border-line bg-[#15181b] p-5 sm:grid-cols-3 sm:p-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.13em] text-accent">01 · Tell us</p>
            <p className="mt-1 text-sm text-ink">Enter your contact and car details.</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.13em] text-accent">02 · Show us</p>
            <p className="mt-1 text-sm text-ink">Add at least one clear photo of your car.</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.13em] text-accent">03 · Let's talk</p>
            <p className="mt-1 text-sm text-ink">Our team reviews the enquiry and discusses next steps.</p>
          </div>
        </div>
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
