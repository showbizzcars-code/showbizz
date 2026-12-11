import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { Reveal } from "@/components/site/motion";
import { SiteShell } from "@/components/site/shell";
import { DEFAULT_DESCRIPTION } from "@/lib/showbizz/brand";
import { listPublishedPosts } from "@/lib/showbizz/content";
import { documentHead, metaDescription } from "@/lib/showbizz/seo";

export const Route = createFileRoute("/blog/")({
  loader: () => listPublishedPosts(),
  head: () =>
    documentHead({
      title: "Journal",
      description: metaDescription(
        "Notes published by Showbizz Cars. Drafts stay off this page.",
        DEFAULT_DESCRIPTION,
      ),
      path: "/blog",
    }),
  component: JournalPage,
});

function JournalPage() {
  const data = Route.useLoaderData();
  return (
    <SiteShell settings={data.settings}>
      <section className="border-b border-line bg-[#101214]">
        <div className="mx-auto max-w-5xl px-5 py-14 sm:px-7 md:py-16">
          <div className="motion-enter">
            <h1 className="font-display text-4xl text-ink sm:text-5xl">Journal</h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
              Posts appear here after the team marks them published.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-5 py-12 sm:px-7 md:py-16">
        {data.posts.length === 0 ? (
          <div className="rounded-card border border-line bg-surface/50 p-8">
            <p className="text-muted">No posts are published yet.</p>
          </div>
        ) : (
          <ul className="grid gap-6 md:grid-cols-2">
            {data.posts.map((post, index) => (
              <Reveal key={post.slug} delayMs={Math.min(index * 60, 240)}>
                <li className="group flex h-full flex-col justify-between rounded-card border border-line bg-surface/85 p-6 transition-all duration-300 hover:-translate-y-0.5 hover:border-muted/60">
                  <div>
                    {post.publishedOn ? (
                      <p className="text-xs tracking-wide tabular-nums text-muted">{post.publishedOn}</p>
                    ) : null}
                    <h2 className="mt-2 font-display text-2xl leading-snug text-ink">
                      <Link
                        to="/blog/$slug"
                        params={{ slug: post.slug }}
                        className="transition-colors hover:text-accent"
                      >
                        {post.title}
                      </Link>
                    </h2>
                    {post.excerpt ? (
                      <p className="mt-3 text-sm leading-relaxed text-muted">{post.excerpt}</p>
                    ) : null}
                  </div>
                  <div className="mt-6 border-t border-line/70 pt-4">
                    <Link
                      to="/blog/$slug"
                      params={{ slug: post.slug }}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-accent transition hover:text-white"
                    >
                      <span>Read article</span>
                      <ArrowRight
                        size={14}
                        className="transition-transform duration-200 group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </Link>
                  </div>
                </li>
              </Reveal>
            ))}
          </ul>
        )}
      </section>
    </SiteShell>
  );
}
