"use client";

import Link from "next/link";
import { TOPICS, type Topic } from "@/lib/constants";
import type { PublicPost } from "@/lib/queries";

interface TopicsSectionProps {
  topicPosts: Record<Topic, PublicPost[]>;
}

export function TopicsSection({ topicPosts }: TopicsSectionProps) {
  // Filter topics that have posts
  const topicsWithPosts = TOPICS.filter((topic) => topicPosts[topic] && topicPosts[topic].length > 0);

  return (
    <section id="topics-section" className="mb-10 scroll-mt-24">
      <div className="mb-6">
        <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">Browse by topic</h2>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {topicsWithPosts.map((topic) => {
          const postCount = topicPosts[topic]?.length || 0;

          return (
            <Link
              key={topic}
              href={`/?topic=${topic}`}
              className="group flex items-center justify-between rounded-xl border border-white/[0.08] bg-trench/30 px-6 py-4 transition hover:border-white/[0.16] hover:bg-white/[0.02]"
            >
              <span className="text-base font-medium text-slate-200 transition group-hover:text-slate-100">
                {topic}
              </span>
              <span className="text-sm text-slate-500">
                {postCount} {postCount === 1 ? "post" : "posts"}
              </span>
            </Link>
          );
        })}
      </div>

      {topicsWithPosts.length === 0 && (
        <p className="py-12 text-center text-slate-500">No topics with posts available yet.</p>
      )}
    </section>
  );
}
