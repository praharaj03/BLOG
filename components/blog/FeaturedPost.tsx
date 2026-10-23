import Link from "next/link";
import { ArrowUpRight, Clock } from "lucide-react";
import type { PublicPost } from "@/lib/queries";
import { formatDate } from "@/lib/utils";
import { PostCover } from "./PostCover";

export function FeaturedPost({ post }: { post: PublicPost }) {
  return (
    <section aria-labelledby="featured-heading" className="mb-12">
      <p className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-ocean-300">Featured article</p>
      <Link href={`/blog/${post.slug}`} className="group grid overflow-hidden rounded-3xl border border-white/[0.08] bg-trench/75 transition duration-300 hover:border-ocean-400/30 hover:shadow-2xl hover:shadow-black/20 md:grid-cols-[1fr_1.05fr]">
        <div className="flex flex-col justify-center p-6 sm:p-9 lg:p-12">
          <span className="w-fit rounded-full border border-ocean-400/25 bg-ocean-400/[0.08] px-3 py-1 text-xs text-ocean-200">{post.topic}</span>
          <h2 id="featured-heading" className="mt-5 font-serif text-3xl font-semibold leading-tight text-slate-50 transition group-hover:text-ocean-200 sm:text-4xl">{post.title}</h2>
          {post.excerpt ? <p className="mt-4 line-clamp-3 text-sm leading-7 text-slate-400 sm:text-base">{post.excerpt}</p> : null}
          <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
            <span>{formatDate(post.publishedAt)}</span>
            <span className="inline-flex items-center gap-1.5"><Clock size={14} />{post.readingTime} min read</span>
            <span>By {post.authorName}</span>
          </div>
          <span className="mt-7 inline-flex items-center gap-2 text-sm font-medium text-ocean-300">Read featured post <ArrowUpRight size={16} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" /></span>
        </div>
        <div className="relative order-first aspect-[16/9] overflow-hidden bg-black/20 md:order-last md:aspect-auto md:min-h-[340px]">
          {post.coverUrl || post.coverFileId ? (
            <PostCover src={post.coverUrl || `/api/media/${post.coverFileId}`} alt={post.coverAlt} sizes="(max-width: 768px) 100vw, 55vw" priority className="object-cover transition duration-700 group-hover:scale-[1.025]" />
          ) : <div className="grid h-full min-h-52 place-items-center font-serif text-5xl text-ocean-300/40">{post.topic}</div>}
        </div>
      </Link>
    </section>
  );
}
