"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import type { PublicPost } from "@/lib/queries";
import { PostCard } from "./PostCard";

export function PostFeed({ initialItems, initialOffset, total, filters, previousHref }: {
  initialItems: PublicPost[];
  initialOffset: number;
  total: number;
  filters: { sort: string; topic?: string; q?: string };
  previousHref?: string;
}) {
  const [items, setItems] = useState(initialItems);
  const [offset, setOffset] = useState(initialOffset);
  const [count, setCount] = useState(total);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const inFlight = useRef(false);

  async function loadMore() {
    if (inFlight.current) return;
    inFlight.current = true;
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams({ sort: filters.sort, skip: String(offset), limit: "6" });
      if (filters.topic) query.set("topic", filters.topic);
      if (filters.q) query.set("q", filters.q);
      const response = await fetch(`/api/posts?${query}`);
      if (!response.ok) throw new Error("Unable to load posts");
      const data: { items: PublicPost[]; total: number } = await response.json();
      setItems((current) => {
        const existing = new Set(current.map((post) => post.id));
        return [...current, ...data.items.filter((post) => !existing.has(post.id))];
      });
      setOffset(offset + data.items.length);
      setCount(data.items.length ? data.total : offset);
    } catch {
      setError("Could not load more posts. Please try again.");
    } finally {
      inFlight.current = false;
      setLoading(false);
    }
  }

  return <>
    <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((post, index) => <PostCard key={post.id} post={post} index={index} />)}
    </div>
    {previousHref || offset < count ? <nav aria-label="Pagination" className="mt-12 flex items-center justify-center gap-3">
      {previousHref ? <Link href={previousHref} className="btn-ghost">Previous</Link> : null}
      {offset < count ? <button type="button" className="btn" onClick={loadMore} disabled={loading} aria-busy={loading}>
        {loading ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : null}
        {loading ? "Loading…" : "Show more"}
      </button> : null}
    </nav> : null}
    {error ? <p role="alert" className="mt-4 text-center text-sm text-rose-400">{error}</p> : null}
  </>;
}
