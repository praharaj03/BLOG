"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { useSignInRedirect } from "@/components/auth/useSignInRedirect";
import { CornerDownRight, MessageCircle, Trash2 } from "lucide-react";
import type { PublicComment } from "@/lib/queries";
import { formatDate } from "@/lib/utils";

type Props = {
  postId: string;
  initialComments: PublicComment[];
  userId: string | null;
  isAdmin: boolean;
};

export function CommentSection({ postId, initialComments, userId, isAdmin }: Props) {
  const openSignIn = useSignInRedirect();
  const [comments, setComments] = useState(initialComments);
  const [draft, setDraft] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Group replies under their parent (max one level deep, enforced by the API).
  const { roots, repliesByParent } = useMemo(() => {
    const repliesByParent = new Map<string, PublicComment[]>();
    const roots: PublicComment[] = [];
    for (const c of comments) {
      if (c.parentId) {
        const list = repliesByParent.get(c.parentId) ?? [];
        list.push(c);
        repliesByParent.set(c.parentId, list);
      } else {
        roots.push(c);
      }
    }
    return { roots, repliesByParent };
  }, [comments]);

  const total = comments.filter((c) => !c.isDeleted).length;

  async function post(body: string, parentId: string | null) {
    if (!userId) return openSignIn();
    if (!body.trim()) return setError("Write something first");
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/posts/${postId}/comments`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body, parentId }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(typeof data?.error === "string" ? data.error : "Could not post comment. Please try again.");
        return;
      }
      setComments((prev) => [...prev, data.comment]);
      setDraft(""); setReplyTo(null);
    } catch {
      setError("Could not post comment. Please try again.");
    } finally { setSaving(false); }
  }

  async function remove(id: string) {
    setError(null);
    try {
      const res = await fetch(`/api/comments/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Could not delete comment.");
      setComments((prev) => prev.map((comment) => comment.id === id ? { ...comment, isDeleted: true, body: "" } : comment));
    } catch { setError("Could not delete comment. Please try again."); }
  }

  function Avatar({ c }: { c: PublicComment }) {
    return c.authorImage ? (
      <Image src={c.authorImage} alt="" width={36} height={36} unoptimized className="h-9 w-9 rounded-full ring-1 ring-ocean-400/30" />
    ) : (
      <span className="grid h-9 w-9 place-items-center rounded-full bg-ocean-900 text-sm text-ocean-200">
        {c.authorName[0]}
      </span>
    );
  }

  function renderComment({ c, nested = false }: { c: PublicComment; nested?: boolean }) {
    const canDelete = !c.isDeleted && (c.userId === userId || isAdmin);
    return (
      <div className={`flex gap-3 ${nested ? "ml-10 border-l border-ocean-400/10 pl-5" : ""}`}>
        <Avatar c={c} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <p className="text-sm font-medium text-slate-200">{c.authorName}</p>
            <span className="text-xs text-slate-500">{formatDate(c.createdAt)}</span>
            {canDelete ? (
              <button onClick={() => remove(c.id)} aria-label="Delete comment" className="ml-auto text-slate-500 transition hover:text-rose-400">
                <Trash2 size={14} />
              </button>
            ) : null}
          </div>
          <p className={`mt-1.5 whitespace-pre-line text-sm leading-6 ${c.isDeleted ? "italic text-slate-600" : "text-slate-300"}`}>
            {c.isDeleted ? "This comment was deleted." : c.body}
          </p>
          {!nested && !c.isDeleted ? (
            <button
              onClick={() => {
                setReplyTo(replyTo === c.id ? null : c.id);
                setDraft("");
              }}
              className="mt-2 inline-flex items-center gap-1.5 text-xs text-ocean-300 transition hover:text-ocean-200"
            >
              <CornerDownRight size={13} /> Reply
            </button>
          ) : null}

          {replyTo === c.id ? (
            <div className="mt-3 space-y-2">
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                rows={2}
                maxLength={1000}
                placeholder={`Reply to ${c.authorName}`}
                className="input resize-y"
                autoFocus
              />
              {error ? <p role="alert" className="text-xs text-rose-400">{error}</p> : null}
              <div className="flex justify-end gap-2">
                <button className="btn-ghost" onClick={() => setReplyTo(null)}>Cancel</button>
                <button className="btn" disabled={saving} onClick={() => post(draft, c.id)}>
                  {saving ? "Posting…" : "Reply"}
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <section aria-labelledby="comments-heading" className="mt-16">
      <h2 id="comments-heading" className="flex items-center gap-2 text-2xl font-semibold">
        <MessageCircle size={22} className="text-ocean-400" /> Comments
        <span className="text-base font-normal text-slate-500">({total})</span>
      </h2>

      {userId ? (
        <div className="card mt-6 space-y-3 p-5">
          <textarea
            value={replyTo ? "" : draft}
            onChange={(e) => setDraft(e.target.value)}
            disabled={!!replyTo}
            rows={3}
            maxLength={1000}
            placeholder="Share your thoughts…"
            className="input resize-y"
          />
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-rose-400" role="alert">{error}</p>
            <button className="btn" disabled={saving || !draft.trim() || !!replyTo} onClick={() => post(draft, null)}>
              {saving ? "Posting…" : "Post comment"}
            </button>
          </div>
        </div>
      ) : (
        <div className="card mt-6 flex flex-wrap items-center justify-between gap-4 p-5">
          <p className="text-sm text-slate-400">Sign in to join the conversation.</p>
          <button className="btn" onClick={() => openSignIn()}>Sign in</button>
        </div>
      )}

      <div className="mt-8 space-y-7">
        {roots.map((c) => (
          <div key={c.id} className="space-y-5">
            {renderComment({ c })}
            {(repliesByParent.get(c.id) ?? []).map((r) => (
              <div key={r.id}>{renderComment({ c: r, nested: true })}</div>
            ))}
          </div>
        ))}
        {roots.length === 0 ? <p className="text-sm text-slate-500">No comments yet.</p> : null}
      </div>
    </section>
  );
}
