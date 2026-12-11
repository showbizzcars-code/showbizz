import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ChevronDown } from "lucide-react";
import { Reveal } from "@/components/site/motion";
import { SiteShell } from "@/components/site/shell";
import { DEFAULT_DESCRIPTION } from "@/lib/showbizz/brand";
import { listPublishedFaqs } from "@/lib/showbizz/content";
import { documentHead, faqJsonLd, metaDescription } from "@/lib/showbizz/seo";

export const Route = createFileRoute("/faq")({
  loader: () => listPublishedFaqs(),
  head: ({ loaderData }) =>
    documentHead({
      title: "Questions",
      description: metaDescription(
        "Questions Showbizz Cars has chosen to publish. Unpublished answers stay off this page.",
        DEFAULT_DESCRIPTION,
      ),
      path: "/faq",
      jsonLd: loaderData && loaderData.faqs.length > 0 ? faqJsonLd(loaderData.faqs) : undefined,
    }),
  component: FaqPage,
});

function FaqPage() {
  const data = Route.useLoaderData();
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <SiteShell settings={data.settings}>
      <section className="border-b border-line bg-[#101214]">
        <div className="mx-auto max-w-4xl px-5 py-14 sm:px-7 md:py-16">
          <div className="motion-enter">
            <h1 className="font-display text-4xl text-ink sm:text-5xl">Questions</h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
              Only answers the team has published are listed. Booking rules are not invented here.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-5 py-12 sm:px-7 md:py-16">
        {data.faqs.length === 0 ? (
          <div className="rounded-card border border-line bg-surface/50 p-8">
            <p className="text-muted">No questions are published yet.</p>
          </div>
        ) : (
          <dl className="divide-y divide-line border-y border-line">
            {data.faqs.map((faq, index) => {
              const isOpen = openIndex === index;
              return (
                <Reveal key={faq.question} delayMs={Math.min(index * 45, 220)}>
                  <div>
                    <dt>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenIndex(isOpen ? null : index)}
                        className="flex w-full items-center justify-between gap-4 py-6 text-left transition-colors hover:text-accent"
                      >
                        <span className="font-display text-2xl text-ink">{faq.question}</span>
                        <ChevronDown
                          size={20}
                          className={`shrink-0 text-muted transition-transform duration-200 ${
                            isOpen ? "rotate-180 text-accent" : ""
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    </dt>
                    <dd
                      className={`grid transition-[grid-template-rows,opacity] duration-250 ease-out ${
                        isOpen ? "grid-rows-[1fr] pb-6 opacity-100" : "grid-rows-[0fr] opacity-0"
                      }`}
                    >
                      <div className="overflow-hidden">
                        <p className="max-w-3xl whitespace-pre-wrap text-base leading-relaxed text-muted">
                          {faq.answer}
                        </p>
                      </div>
                    </dd>
                  </div>
                </Reveal>
              );
            })}
          </dl>
        )}
      </section>
    </SiteShell>
  );
}
