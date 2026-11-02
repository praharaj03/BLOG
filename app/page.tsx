import { Suspense } from "react";
import Link from "next/link";
import { Hero } from "@/components/blog/Hero";
import { FilterBar } from "@/components/blog/FilterBar";
import { PostCard } from "@/components/blog/PostCard";
import { listPosts } from "@/lib/queries";
import { isSortKey, isTopic } from "@/lib/constants";
import { site } from "@/lib/site";
import { FeaturedPost } from "@/components/blog/FeaturedPost";
import { PostGridSkeleton, LoadingSpinner } from "@/components/ui/LoadingSpinner";

export const metadata = {
  title: "Blog",
  description: "Ideas, insights, and stories across technology, culture, life, and more from Abhisek Praharaj.",
  alternates: { canonical: "/" },
};

type SearchParams = Promise<{ sort?: string; topic?: string; q?: string; page?: string }>;

function pageHref(sp: { sort?: string; topic?: string; q?: string }, page: number) {
  const next = new URLSearchParams();
  if (sp.sort) next.set("sort", sp.sort);
  if (sp.topic) next.set("topic", sp.topic);
  if (sp.q) next.set("q", sp.q);
  if (page > 1) next.set("page", String(page));
  const qs = next.toString();
  return `/${qs ? `?${qs}` : ""}#posts`;
}

export default async function HomePage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const sort = isSortKey(sp.sort) ? sp.sort : "latest";
  const topic = isTopic(sp.topic) ? sp.topic : undefined;
  const q = sp.q?.slice(0, 100).trim() || undefined;
  const page = Math.max(1, Number(sp.page) || 1);

  const canFeature = !topic && !q && sort === "latest";
  const featuredPage = canFeature && page === 1;
  const limit = featuredPage ? 7 : 6;
  const skip = page === 1 ? 0 : (canFeature ? 7 : 6) + (page - 2) * 6;
  const { items, total } = await listPosts({ sort, topic, q, page, limit, skip });
  // Keep a single result in the post grid so it is always visible as a post card.
  // The featured layout is used when there are other posts to browse below it.
  const featured = featuredPage && items.length > 1 ? items[0] : undefined;
  const visibleItems = featured ? items.slice(1) : items;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebSite",
            name: site.name,
            url: site.url,
            description: site.description,
            author: { "@type": "Person", name: site.name, url: site.portfolio },
          }).replace(/</g, "\\u003c"),
        }}
      />
      <Hero />

      <section className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
        {featured ? <FeaturedPost post={featured} /> : null}
        <Suspense fallback={<div className="h-28" />}>
          <FilterBar />
        </Suspense>

        <p id="posts" className="mt-8 text-sm text-slate-500" aria-live="polite">
          {total === 0 ? "No posts match your filters." : `${total} ${total === 1 ? "post" : "posts"}`}
          {q ? <> for “{q}”</> : null}
          {topic ? <> in {topic}</> : null}
        </p>

        {visibleItems.length > 0 ? (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {visibleItems.map((post, i) => (
              <PostCard key={post.id} post={post} index={i} />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="card mt-6 grid place-items-center px-6 py-20 text-center">
            <p className="text-lg font-medium text-slate-200">Nothing here yet</p>
            <p className="mt-2 text-sm text-slate-500">Try a different topic or search term.</p>
            <Link href="/" className="btn-ghost mt-6">Clear filters</Link>
          </div>
        ) : null}

        {page > 1 || total > skip + items.length ? (
          <nav aria-label="Pagination" className="mt-12 flex items-center justify-center gap-3">
            {page > 1 ? (
              <Link href={pageHref({ sort, topic, q }, page - 1)} className="btn-ghost">Previous</Link>
            ) : null}
            {total > skip + items.length ? (
              <Link href={pageHref({ sort, topic, q }, page + 1)} className="btn-primary">Show more</Link>
            ) : null}
          </nav>
        ) : null}
      </section>
    </>
  );
}
