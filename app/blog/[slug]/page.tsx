import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock, Eye } from "lucide-react";
import { getAdminContext, getIdentity } from "@/lib/auth";
import { getPostBySlug, getPostComments, getPostReviews, hasLiked } from "@/lib/queries";
import { site } from "@/lib/site";
import { compact, formatDate } from "@/lib/utils";
import { Markdown } from "@/components/blog/Markdown";
import { LikeButton } from "@/components/blog/LikeButton";
import { ViewTracker } from "@/components/blog/ViewTracker";
import { ReviewSection } from "@/components/blog/ReviewSection";
import { CommentSection } from "@/components/blog/CommentSection";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) return { title: "Post not found" };

  const image = post.coverUrl || (post.coverFileId ? `${site.url}/api/media/${post.coverFileId}` : undefined);
  return {
    title: post.title,
    description: post.excerpt,
    alternates: { canonical: `${site.url}/blog/${post.slug}` },
    openGraph: {
      type: "article",
      title: post.title,
      description: post.excerpt,
      publishedTime: post.publishedAt ?? undefined,
      tags: post.tags,
      images: image ? [image] : undefined,
    },
  };
}

export default async function PostPage({ params }: { params: Params }) {
  const { slug } = await params;
  const admin = await getAdminContext();
  const identity = await getIdentity();

  // Drafts are visible only to the admin.
  const post = await getPostBySlug(slug, Boolean(admin));
  if (!post) notFound();

  const [reviews, comments, liked] = await Promise.all([
    getPostReviews(post.id),
    getPostComments(post.id),
    identity ? hasLiked(post.id, identity.userId) : Promise.resolve(false),
  ]);

  const avg = reviews.length
    ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) * 10) / 10
    : 0;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    author: { "@type": "Person", name: site.name, url: site.portfolio },
    keywords: post.tags.join(", "),
    mainEntityOfPage: `${site.url}/blog/${post.slug}`,
  };

  return (
    <article className="mx-auto max-w-3xl px-4 pb-24 pt-10 sm:px-6 sm:pt-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <ViewTracker postId={post.id} />

      <Link href="/" className="inline-flex items-center gap-2 text-sm text-slate-500 transition hover:text-ocean-300">
        <ArrowLeft size={15} /> All posts
      </Link>

      {post.status === "draft" ? (
        <p className="mt-6 inline-flex rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-xs text-amber-300">
          Draft · only you can see this
        </p>
      ) : null}

      <header className="animate-rise mt-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="chip border-ocean-400/30 bg-ocean-400/10 text-ocean-200">{post.topic}</span>
          {post.tags.map((t) => (
            <span key={t} className="text-xs text-slate-500">#{t}</span>
          ))}
        </div>
        <h1 className="mt-5 text-3xl font-bold leading-tight sm:text-5xl">{post.title}</h1>
        {post.excerpt ? <p className="mt-4 text-lg leading-8 text-slate-400">{post.excerpt}</p> : null}
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-500">
          <span>{site.name}</span>
          <span>{formatDate(post.publishedAt)}</span>
          <span className="inline-flex items-center gap-1.5"><Clock size={14} />{post.readingTime} min read</span>
          <span className="inline-flex items-center gap-1.5"><Eye size={14} />{compact(post.viewCount)} views</span>
        </div>
      </header>

      {post.coverUrl || post.coverFileId ? (
        <figure className="animate-rise mt-10 overflow-hidden rounded-2xl border border-white/[0.06] [animation-delay:120ms]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={post.coverUrl || `/api/media/${post.coverFileId}`}
            alt={post.coverAlt || post.title}
            className="w-full object-cover"
          />
        </figure>
      ) : null}

      <div className="mt-12">
        <Markdown>{post.content}</Markdown>
      </div>

      <div className="mt-12 flex flex-wrap items-center gap-4 border-y border-white/[0.06] py-6">
        <LikeButton
          postId={post.id}
          initialLiked={liked}
          initialCount={post.likeCount}
          signedIn={Boolean(identity)}
        />
        <span className="text-sm text-slate-500">
          {compact(post.commentCount)} comments · {avg ? `${avg.toFixed(1)} ★` : "No ratings yet"}
        </span>
      </div>

      <ReviewSection
        postId={post.id}
        initialReviews={reviews}
        avg={avg}
        count={reviews.length}
        userId={identity?.userId ?? null}
        isAdmin={Boolean(admin)}
      />

      <CommentSection
        postId={post.id}
        initialComments={comments}
        userId={identity?.userId ?? null}
        isAdmin={Boolean(admin)}
      />
    </article>
  );
}
