import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { SiteShell } from "@/components/site/shell";
import { DEFAULT_DESCRIPTION } from "@/lib/showbizz/brand";
import { getPublishedPost } from "@/lib/showbizz/content";
import { blogPostingJsonLd, documentHead, metaDescription } from "@/lib/showbizz/seo";

export const Route = createFileRoute("/blog/$slug")({
  loader: async ({ params }) => {
    const data = await getPublishedPost({ data: params.slug });
    if (!data) throw notFound();
    return data;
  },
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ title: "Journal" }] };
    const { post, origin } = loaderData;
    return documentHead({
      title: post.metaTitle || post.title,
      description: metaDescription(post.metaDescription || post.excerpt, DEFAULT_DESCRIPTION),
      path: `/blog/${post.slug}`,
      jsonLd: blogPostingJsonLd(post, origin ? `${origin}/blog/${post.slug}` : null),
    });
  },
  notFoundComponent: PostMissing,
  component: PostPage,
});

function PostPage() {
  const { post, settings } = Route.useLoaderData();
  return (
    <SiteShell settings={settings}>
      <article className="mx-auto max-w-3xl px-5 py-12 sm:px-7 md:py-16">
        <div className="motion-enter">
          <Link
            to="/blog"
            className="inline-flex min-h-10 items-center gap-2 text-sm text-muted transition hover:text-ink"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Journal</span>
          </Link>

          <header className="mt-6 border-b border-line pb-8">
            {post.publishedOn ? (
              <p className="text-xs font-medium tracking-wider tabular-nums text-muted">{post.publishedOn}</p>
            ) : null}
            <h1 className="mt-3 font-display text-4xl leading-tight text-ink sm:text-5xl">{post.title}</h1>
            {post.excerpt ? (
              <p className="mt-5 text-lg leading-relaxed text-muted">{post.excerpt}</p>
            ) : null}
          </header>

          {post.body ? (
            <div className="mt-8 whitespace-pre-wrap text-base leading-[1.75] text-[#d8dce2]">
              {post.body}
            </div>
          ) : (
            <p className="mt-8 text-muted">This post has no body yet.</p>
          )}
        </div>
      </article>
    </SiteShell>
  );
}

function PostMissing() {
  return (
    <SiteShell>
      <section className="mx-auto max-w-3xl px-5 py-20 sm:px-7">
        <h1 className="font-display text-4xl text-ink">This post is not published</h1>
        <p className="mt-6">
          <Link
            to="/blog"
            className="inline-flex h-11 items-center gap-2 rounded-control border border-line bg-surface px-5 text-sm font-medium text-ink transition hover:border-accent"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Back to the journal</span>
          </Link>
        </p>
      </section>
    </SiteShell>
  );
}
