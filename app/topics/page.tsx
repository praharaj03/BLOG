import type { Metadata } from "next";
import { TopicsSection } from "@/components/blog/TopicsSection";
import { getPostsByTopics } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Topics",
  description: "Browse blog posts by topic.",
  alternates: { canonical: "/topics" },
};

export default async function TopicsPage() {
  const topicPosts = await getPostsByTopics();

  return (
    <main className="mx-auto max-w-6xl px-4 pb-24 pt-10 sm:px-6 sm:pt-14">
      <header className="mb-8 max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ocean-300">Explore</p>
        <h1 className="mt-3 text-3xl font-bold sm:text-4xl">Browse by topic</h1>
        <p className="mt-3 text-sm leading-6 text-slate-400">
          Choose a topic to explore its posts. Expand another topic to switch your view.
        </p>
      </header>
      <TopicsSection topicPosts={topicPosts} />
    </main>
  );
}
