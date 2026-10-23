import Link from "next/link";
import { Eye, Heart, MessageCircle, Star } from "lucide-react";
import type { PublicPost } from "@/lib/queries";
import { compact, formatDate } from "@/lib/utils";
import { PostCover } from "@/components/blog/PostCover";

export function PostCard({ post, index = 0 }: { post: PublicPost; index?: number }) {
  return (
    <Link
      href={`/blog/${post.slug}`}
      style={{ animationDelay: `${Math.min(index, 8) * 60}ms` }}
      className="group card animate-rise flex flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:border-ocean-500/30 hover:shadow-xl hover:shadow-black/20"
    >
      <div className="relative aspect-[16/9] overflow-hidden bg-stone-100">
        {post.coverUrl || post.coverFileId ? (
          <PostCover
            src={post.coverUrl || `/api/media/${post.coverFileId}`}
            alt={post.coverAlt}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="grid h-full place-items-center font-serif text-4xl font-bold text-ocean-400/30">
            {post.topic.split(" ")[0]}
          </div>
        )}
        <span className="absolute left-3 top-3 rounded-sm bg-abyss/95 px-2.5 py-1 text-[11px] font-medium text-ocean-300">
          {post.topic}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <p className="text-xs text-slate-500">
          {formatDate(post.publishedAt)} · {post.readingTime} min read · By {post.authorName}
        </p>
        <h2 className="mt-2 line-clamp-2 font-serif text-xl font-semibold leading-snug text-slate-100 transition group-hover:text-ocean-300">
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
