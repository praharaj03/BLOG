import type { MetadataRoute } from "next";
import { connectDB } from "@/lib/db";
import { Post } from "@/models/Post";
import { site } from "@/lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connectDB();
  const posts = await Post.find({ status: "published" })
    .select("slug updatedAt")
    .lean<{ slug: string; updatedAt: Date }[]>();

  return [
    { url: site.url, changeFrequency: "daily", priority: 1 },
    ...posts.map((p) => ({
      url: `${site.url}/blog/${p.slug}`,
      lastModified: p.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
