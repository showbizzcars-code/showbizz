import { createFileRoute } from "@tanstack/react-router";
import { Reveal } from "@/components/site/motion";
import { SiteShell } from "@/components/site/shell";
import { DEFAULT_DESCRIPTION } from "@/lib/showbizz/brand";
import { listPublishedTestimonials } from "@/lib/showbizz/content";
import { documentHead, metaDescription } from "@/lib/showbizz/seo";

export const Route = createFileRoute("/testimonials")({
  loader: () => listPublishedTestimonials(),
  head: () =>
    documentHead({
      title: "Testimonials",
      description: metaDescription(
        "Testimonials published by Showbizz Cars. None are shown until the team publishes them.",
        DEFAULT_DESCRIPTION,
      ),
      path: "/testimonials",
    }),
  component: TestimonialsPage,
});

function TestimonialsPage() {
  const data = Route.useLoaderData();
  return (
    <SiteShell settings={data.settings}>
      <section className="border-b border-line bg-[#101214]">
        <div className="mx-auto max-w-5xl px-5 py-14 sm:px-7 md:py-16">
          <div className="motion-enter">
            <h1 className="font-display text-4xl text-ink sm:text-5xl">Testimonials</h1>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-5 py-12 sm:px-7 md:py-16">
        {data.testimonials.length === 0 ? (
          <div className="rounded-card border border-line bg-surface/50 p-8">
            <p className="text-muted">No testimonials are published.</p>
          </div>
        ) : (
          <ul className="grid gap-6 md:grid-cols-2">
            {data.testimonials.map((item, index) => (
              <Reveal key={`${item.authorName}-${item.quote}`} delayMs={Math.min(index * 60, 240)}>
                <li className="flex h-full flex-col justify-between rounded-card border border-line bg-surface/85 p-6 transition-colors duration-200 hover:border-muted/60">
                  <blockquote className="flex h-full flex-col justify-between">
                    <p className="text-base leading-relaxed text-ink">“{item.quote}”</p>
                    <footer className="mt-6 border-t border-line/70 pt-4 text-xs tracking-wide text-muted">
                      <span className="font-medium text-[#d2d6dc]">{item.authorName}</span>
                      {item.attribution ? ` · ${item.attribution}` : ""}
                    </footer>
                  </blockquote>
                </li>
              </Reveal>
            ))}
          </ul>
        )}
      </section>
    </SiteShell>
  );
}
