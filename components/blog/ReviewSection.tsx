"use client";

import { useState } from "react";
import Image from "next/image";
import { useSignInRedirect } from "@/components/auth/useSignInRedirect";
import { Star, Trash2 } from "lucide-react";
import type { PublicReview } from "@/lib/queries";
import { formatDate } from "@/lib/utils";

type Props = {
  postId: string;
  initialReviews: PublicReview[];
  avg: number;
  count: number;
  userId: string | null;
  isAdmin: boolean;
};

function Stars({ value, onChange, size = 18 }: { value: number; onChange?: (v: number) => void; size?: number }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  return (
    <div className="inline-flex gap-1" role={onChange ? "radiogroup" : "img"} aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          disabled={!onChange}
          onMouseEnter={() => onChange && setHover(n)}
          onMouseLeave={() => onChange && setHover(0)}
          onClick={() => onChange?.(n)}
          role={onChange ? "radio" : undefined}
          aria-checked={onChange ? n === value : undefined}
          tabIndex={onChange ? (n === (value || 1) ? 0 : -1) : -1}
          onKeyDown={(event) => {
            if (!onChange) return;
            const next = event.key === "ArrowRight" || event.key === "ArrowUp" ? Math.min(5, n + 1) :
              event.key === "ArrowLeft" || event.key === "ArrowDown" ? Math.max(1, n - 1) :
              event.key === "Home" ? 1 : event.key === "End" ? 5 : null;
            if (next === null) return;
            event.preventDefault(); onChange(next);
            (event.currentTarget.parentElement?.children[next - 1] as HTMLButtonElement)?.focus();
          }}
          aria-label={`${n} star${n > 1 ? "s" : ""}`}
          className={`transition duration-150 ${onChange ? "cursor-pointer hover:scale-110" : "cursor-default"}`}
        >
          <Star size={size} className={n <= shown ? "fill-ocean-300 text-ocean-300" : "text-slate-600"} />
        </button>
      ))}
    </div>
  );
}

export function ReviewSection({ postId, initialReviews, avg, count, userId, isAdmin }: Props) {
  const openSignIn = useSignInRedirect();
  const [reviews, setReviews] = useState(initialReviews);
  const [summary, setSummary] = useState({ avg, count });
  const initialMine = initialReviews.find((review) => review.userId === userId);
  const [rating, setRating] = useState(initialMine?.rating ?? 0);
  const [body, setBody] = useState(initialMine?.body ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const mine = userId ? reviews.find((r) => r.userId === userId) : undefined;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!userId) return openSignIn();
    if (!rating) return setError("Pick a star rating first");
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/posts/${postId}/reviews`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rating, body }),
      });
      if (!res.ok) throw new Error("Could not save your review.");
      const data: { reviews: PublicReview[]; summary: { avg: number; count: number } } = await res.json();
      setReviews(data.reviews); setSummary(data.summary);
    } catch { setError("Could not save your review. Please try again."); }
    finally { setSaving(false); }
  }

  async function remove(id: string) {
    setError(null);
    try {
      const res = await fetch(`/api/reviews/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Could not delete review.");
      const data: { summary: { avg: number; count: number } } = await res.json();
      setReviews((current) => current.filter((review) => review.id !== id)); setSummary(data.summary);
      if (reviews.find((review) => review.id === id)?.userId === userId) { setRating(0); setBody(""); }
    } catch { setError("Could not delete review. Please try again."); }
  }

  return (
    <section aria-labelledby="reviews-heading" className="mt-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="reviews-heading" className="text-2xl font-semibold">Reviews</h2>
          <div className="mt-2 flex items-center gap-3 text-sm text-slate-400">
            <Stars value={Math.round(summary.avg)} />
            <span className="tabular-nums text-slate-200">{summary.avg ? summary.avg.toFixed(1) : "—"}</span>
            <span>· {summary.count} {summary.count === 1 ? "review" : "reviews"}</span>
          </div>
        </div>
      </div>

      <form onSubmit={submit} className="card mt-6 space-y-4 p-5">
        <p className="text-sm font-medium text-slate-200">
          {mine ? "Update your review" : "Leave a review"}
        </p>
        <Stars value={rating || mine?.rating || 0} onChange={setRating} size={26} />
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={1000}
          rows={3}
          placeholder={userId ? "What did you think? (optional)" : "Sign in to leave a review"}
          disabled={!userId}
          className="input resize-y"
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-rose-400" role="alert">{error}</p>
          {userId ? (
            <button className="btn" disabled={saving}>
              {saving ? "Saving…" : mine ? "Update review" : "Submit review"}
            </button>
          ) : (
            <button type="button" className="btn" onClick={() => openSignIn()}>Sign in to review</button>
          )}
        </div>
      </form>

      <ul className="mt-8 space-y-4">
        {reviews.map((r) => (
          <li key={r.id} className="card flex gap-4 p-5">
            {r.authorImage ? (
              <Image src={r.authorImage} alt="" width={40} height={40} className="h-10 w-10 rounded-full ring-1 ring-ocean-400/30" unoptimized />
            ) : (
              <span className="grid h-10 w-10 place-items-center rounded-full bg-ocean-900 text-sm text-ocean-200">
                {r.authorName[0]}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <p className="font-medium text-slate-200">{r.authorName}</p>
                <span className="text-xs text-slate-500">{formatDate(r.createdAt)}</span>
                {(r.userId === userId || isAdmin) ? (
                  <button
                    onClick={() => remove(r.id)}
                    aria-label="Delete review"
                    className="ml-auto text-slate-500 transition hover:text-rose-400"
                  >
                    <Trash2 size={14} />
                  </button>
                ) : null}
              </div>
              <Stars value={r.rating} size={14} />
              {r.body ? <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-400">{r.body}</p> : null}
            </div>
          </li>
        ))}
        {reviews.length === 0 ? <li className="text-sm text-slate-500">No reviews yet. Be the first.</li> : null}
      </ul>
    </section>
  );
}
