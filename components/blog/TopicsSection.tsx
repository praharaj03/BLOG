"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { TOPICS, type Topic } from "@/lib/constants";
import type { PublicPost } from "@/lib/queries";
import { PostCard } from "./PostCard";

interface TopicsSectionProps {
  topicPosts: Partial<Record<Topic, PublicPost[]>>;
}

export function TopicsSection({ topicPosts }: TopicsSectionProps) {
  const [expandedTopic, setExpandedTopic] = useState<Topic | null>(null);
  const [visibleCount, setVisibleCount] = useState(6);
  const topicsWithPosts = TOPICS.filter((topic) => topicPosts[topic] && topicPosts[topic].length > 0);

  return (
    <section id="topics" className="mb-10 scroll-mt-24">
      <div className="mb-4">
        <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">Browse by topic</h2>
      </div>
      <ul className="space-y-2">
        {topicsWithPosts.map((topic) => {
          const posts = topicPosts[topic] ?? [];
          const isExpanded = expandedTopic === topic;
          const visiblePosts = posts.slice(0, isExpanded ? visibleCount : 6);
          return (
            <li key={topic} className="overflow-hidden rounded-xl border border-white/[0.08] bg-trench/30">
              <button
                type="button"
                aria-expanded={isExpanded}
                aria-controls={`topic-${TOPICS.indexOf(topic)}`}
                onClick={() => {
                  setExpandedTopic(isExpanded ? null : topic);
                  setVisibleCount(6);
                }}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-white/[0.02]"
              >
                <span className="font-medium text-slate-200">{topic}</span>
                <span className="flex items-center gap-3 text-sm text-slate-500">
                  {posts.length} {posts.length === 1 ? "post" : "posts"}
                  <ChevronDown size={16} className={`transition-transform duration-300 ${isExpanded ? "rotate-180" : ""}`} />
                </span>
              </button>
              <div
                id={`topic-${TOPICS.indexOf(topic)}`}
                className="grid transition-[grid-template-rows,opacity] duration-300 ease-in-out"
                style={{ gridTemplateRows: isExpanded ? "1fr" : "0fr", opacity: isExpanded ? 1 : 0 }}
                aria-hidden={!isExpanded}
                inert={!isExpanded}
              >
                <div className="min-h-0 overflow-hidden">
                  <div className="grid gap-5 border-t border-white/[0.06] p-4 sm:grid-cols-2 lg:grid-cols-3">
                    {visiblePosts.map((post, index) => (
                      <PostCard key={post.id} post={post} index={index} />
                    ))}
                  </div>
                  {visibleCount < posts.length ? (
                    <div className="px-4 pb-4 text-center">
                      <button
                        type="button"
                        onClick={() => setVisibleCount((count) => count + 6)}
                        className="btn-ghost"
                      >
                        Show more
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      {topicsWithPosts.length === 0 && (
        <p className="py-12 text-center text-slate-500">No topics with posts available yet.</p>
      )}
    </section>
  );
}
