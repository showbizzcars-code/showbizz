import { createFileRoute } from "@tanstack/react-router";
import { EnquiryForm } from "@/components/site/enquiry-form";
import { SiteShell } from "@/components/site/shell";
import { SocialIconLinks } from "@/components/site/social-icons";
import { BRAND_NAME, DEFAULT_DESCRIPTION } from "@/lib/showbizz/brand";
import { getContactPage } from "@/lib/showbizz/content";
import { enquiryWhatsAppHref, sameAs, subscriptionWhatsAppHref } from "@/lib/showbizz/present";
import { mailtoHref, telHref } from "@/lib/showbizz/settings";
import { documentHead, metaDescription, rentalBusinessLd } from "@/lib/showbizz/seo";

export const Route = createFileRoute("/contact")({
  validateSearch: (search: Record<string, unknown>): { topic?: "subscription" } =>
    search.topic === "subscription" ? { topic: "subscription" } : {},
  loader: () => getContactPage(),
  head: ({ loaderData }) =>
    documentHead({
      title: "Contact",
      description: metaDescription(
        "Send a booking enquiry to Showbizz Cars. The form does not confirm a reservation.",
        DEFAULT_DESCRIPTION,
      ),
      path: "/contact",
      jsonLd: loaderData
        ? rentalBusinessLd(loaderData.origin, {
            publicPhone: loaderData.settings.publicPhone,
            publicEmail: loaderData.settings.publicEmail,
            address: loaderData.settings.address,
            sameAs: sameAs(loaderData.settings),
          })
        : undefined,
    }),
  component: ContactPage,
});

function ContactPage() {
  const data = Route.useLoaderData();
  const search = Route.useSearch();
  const phone = telHref(data.settings.publicPhone);
  const email = mailtoHref(data.settings.publicEmail);
  const whatsApp =
    search.topic === "subscription"
      ? subscriptionWhatsAppHref(data.settings)
      : enquiryWhatsAppHref(data.settings);

  return (
    <SiteShell settings={data.settings}>
      <section className="mx-auto max-w-6xl px-5 py-12 sm:px-7 md:py-16">
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-start lg:gap-12">
          <div className="motion-enter">
            <h1 className="font-display text-4xl text-ink sm:text-5xl">Contact</h1>
            <p className="mt-4 max-w-lg text-base leading-relaxed text-muted">
              Use the form to save an enquiry for {BRAND_NAME}. A person replies. The website will not
              confirm the car or take a payment.
            </p>

            <dl className="mt-8 divide-y divide-line border-y border-line text-sm">
              <div className="py-4">
                <dt className="text-xs font-medium uppercase tracking-[0.14em] text-muted">Address</dt>
                <dd className="mt-1.5">
                  {data.settings.address ? (
                    <span className="whitespace-pre-wrap text-ink">{data.settings.address}</span>
                  ) : (
                    <span className="text-muted">Address is not published yet.</span>
                  )}
                </dd>
              </div>

              <div className="py-4">
                <dt className="text-xs font-medium uppercase tracking-[0.14em] text-muted">Phone</dt>
                <dd className="mt-1.5">
                  {phone && data.settings.publicPhone ? (
                    <a
                      className="text-ink underline decoration-line underline-offset-4 transition hover:text-accent hover:decoration-accent"
                      href={phone}
                    >
                      {data.settings.publicPhone}
                    </a>
                  ) : (
                    <span className="text-muted">Phone is not published yet.</span>
                  )}
                </dd>
              </div>

              <div className="py-4">
                <dt className="text-xs font-medium uppercase tracking-[0.14em] text-muted">Email</dt>
                <dd className="mt-1.5">
                  {email && data.settings.publicEmail ? (
                    <a
                      className="text-ink underline decoration-line underline-offset-4 transition hover:text-accent hover:decoration-accent"
                      href={email}
                    >
                      {data.settings.publicEmail}
                    </a>
                  ) : (
                    <span className="text-muted">Email is not published yet.</span>
                  )}
                </dd>
              </div>

              <div className="py-4">
                <dt className="text-xs font-medium uppercase tracking-[0.14em] text-muted">WhatsApp</dt>
                <dd className="mt-1.5">
                  {whatsApp ? (
                    <a
                      className="text-ink underline decoration-line underline-offset-4 transition hover:text-accent hover:decoration-accent"
                      href={whatsApp}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      WhatsApp
                    </a>
                  ) : (
                    <span className="text-muted">WhatsApp is not published yet.</span>
                  )}
                </dd>
              </div>
            </dl>

            <div className="mt-8">
              <SocialIconLinks settings={data.settings} size="md" />
            </div>
          </div>

          <div className="motion-enter-delay-1">
            <EnquiryForm whatsAppHref={whatsApp} topic={search.topic} />
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
