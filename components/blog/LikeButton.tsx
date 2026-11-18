"use client";

import { useState, useTransition } from "react";
import { useSignInRedirect } from "@/components/auth/useSignInRedirect";
import { Heart } from "lucide-react";

export function LikeButton({
  postId,
  initialLiked,
  initialCount,
  signedIn,
}: {
  postId: string;
  initialLiked: boolean;
  initialCount: number;
  signedIn: boolean;
}) {
  const openSignIn = useSignInRedirect();
  const [liked, setLiked] = useState(initialLiked);
  const [count, setCount] = useState(initialCount);
  const [pending, startTransition] = useTransition();
  const [burst, setBurst] = useState(0);

  function toggle() {
    if (!signedIn) {
      openSignIn();
      return;
    }
    // Optimistic update, rolled back if the server disagrees.
    const prev = { liked, count };
    const nextLiked = !liked;
    setLiked(nextLiked);
    setCount((c) => Math.max(0, c + (nextLiked ? 1 : -1)));
    if (nextLiked) setBurst((b) => b + 1);

    startTransition(async () => {
      try {
        const res = await fetch(`/api/posts/${postId}/like`, { method: "POST" });
        if (!res.ok) throw new Error("Like failed");
        const data: { liked: boolean; likeCount: number } = await res.json();
        setLiked(data.liked);
        setCount(data.likeCount);
      } catch {
        setLiked(prev.liked);
        setCount(prev.count);
      }
    });
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      aria-pressed={liked}
      aria-label={liked ? "Unlike this post" : "Like this post"}
      className={`group relative inline-flex items-center gap-2.5 rounded-full border px-5 py-2.5 text-sm font-medium transition duration-300 active:scale-95 ${
        liked
          ? "border-rose-400/40 bg-rose-400/10 text-rose-300"
          : "border-white/10 text-slate-300 hover:border-ocean-400/40 hover:text-ocean-200"
      }`}
    >
      <span key={burst} className={`relative inline-flex ${burst && liked ? "animate-pop" : ""}`}>
        <Heart size={18} className={liked ? "fill-rose-400 text-rose-400" : "transition group-hover:scale-110"} />
      </span>
      <span className="tabular-nums">{count}</span>
      <span className="text-slate-500">{count === 1 ? "like" : "likes"}</span>
    </button>
  );
}
