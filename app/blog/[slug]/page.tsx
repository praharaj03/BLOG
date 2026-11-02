import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAdminContext, getIdentity } from "@/lib/auth";
import { getPostBySlug } from "@/lib/queries";
import { site } from "@/lib/site";
import { PostArticle } from "@/components/blog/PostArticle";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) return { title: "Post not found" };

  const image = post.coverUrl || (post.coverFileId ? `${site.url}/api/media/${post.coverFileId}` : undefined);
  const description = post.excerpt || site.description;
  return {
    title: post.title,
    description,
    alternates: { canonical: `${site.url}/blog/${post.slug}` },
    openGraph: {
      type: "article",
      title: post.title,
      description,
      publishedTime: post.publishedAt ?? undefined,
      authors: [post.authorName],
      tags: post.tags,
      images: [image || `${site.url}/opengraph-image`],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description,
      images: [image || `${site.url}/opengraph-image`],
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

  return <PostArticle post={post} admin={admin} identity={identity} />;
}
