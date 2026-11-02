import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PostArticle } from "@/components/blog/PostArticle";
import { getAdminContext, getIdentity } from "@/lib/auth";
import { getPostByShareToken } from "@/lib/queries";
import { site } from "@/lib/site";

type Params = Promise<{ token: string }>;

async function findPost(token: string) {
  if (!/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(token)) {
    return null;
  }
  return getPostByShareToken(token);
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { token } = await params;
  const post = await findPost(token);
  if (!post) return { title: "Post not found" };

  const image = post.coverUrl || (post.coverFileId ? `${site.url}/api/media/${post.coverFileId}` : undefined);
  return {
    title: post.title,
    description: post.excerpt || site.description,
    alternates: { canonical: `${site.url}/blog/${post.slug}` },
    openGraph: {
      type: "article",
      title: post.title,
      description: post.excerpt || site.description,
      publishedTime: post.publishedAt ?? undefined,
      authors: [post.authorName],
      tags: post.tags,
      images: [image || `${site.url}/opengraph-image`],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.excerpt || site.description,
      images: [image || `${site.url}/opengraph-image`],
    },
  };
}

export default async function SharedPostPage({ params }: { params: Params }) {
  const { token } = await params;
  const [post, admin, identity] = await Promise.all([
    findPost(token),
    getAdminContext(),
    getIdentity(),
  ]);
  if (!post) notFound();

  return <PostArticle post={post} admin={admin} identity={identity} />;
}
