import Link from "next/link";
import { Eye, Heart, MessageCircle, Star } from "lucide-react";
import type { PublicPost } from "@/lib/queries";
import { compact, formatDate } from "@/lib/utils";

export function PostCard({ post, index = 0 }: { post: PublicPost; index?: number }) {
  return (
    <Link
      href={`/blog/${post.slug}`}
      style={{ animationDelay: `${Math.min(index, 8) * 60}ms` }}
      className="group card animate-rise flex flex-col overflow-hidden transition duration-500 hover:-translate-y-1 hover:border-ocean-400/30 hover:shadow-2xl hover:shadow-ocean-900/40"
    >
      <div className="relative aspect-[16/9] overflow-hidden bg-gradient-to-br from-ocean-900 to-trench">
        {post.coverUrl || post.coverFileId ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={post.coverUrl || `/api/media/${post.coverFileId}`}
            alt={post.coverAlt || post.title}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="grid h-full place-items-center text-4xl font-bold text-ocean-400/20">
            {post.topic.split(" ")[0]}
          </div>
        )}
        <span className="absolute left-3 top-3 rounded-full bg-abyss/70 px-2.5 py-1 text-[11px] font-medium text-ocean-200 backdrop-blur">
          {post.topic}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <p className="text-xs text-slate-500">
          {formatDate(post.publishedAt)} · {post.readingTime} min read
        </p>
        <h2 className="mt-2 line-clamp-2 text-lg font-semibold leading-snug text-slate-100 transition group-hover:text-ocean-200">
          {post.title}
        </h2>
        <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-400">{post.excerpt}</p>

        <div className="mt-auto flex items-center gap-4 pt-5 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5"><Eye size={14} />{compact(post.viewCount)}</span>
          <span className="inline-flex items-center gap-1.5"><Heart size={14} />{compact(post.likeCount)}</span>
          <span className="inline-flex items-center gap-1.5"><MessageCircle size={14} />{compact(post.commentCount)}</span>
          {post.reviewCount > 0 ? (
            <span className="ml-auto inline-flex items-center gap-1.5 text-ocean-300">
              <Star size={14} className="fill-ocean-300" />
              {post.ratingAvg.toFixed(1)}
            </span>
          ) : null}
        </div>
      </div>
    </Link>
  );
}
