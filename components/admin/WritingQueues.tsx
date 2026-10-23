"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import { DeleteButton } from "@/components/admin/DeleteButton";
import { Markdown } from "@/components/blog/Markdown";

type QueueRequest = {
  id: string;
  userId: string;
  name: string;
  email: string;
  status: string;
  requestedAt: string;
  submittedAt: string | null;
  draft: {
    title: string;
    authorName: string;
    excerpt: string;
    content: string;
    topic: string;
  } | null;
};

type Participant = {
  userId: string;
  requestId: string;
  name: string;
  email: string;
  publishedCount: number;
  pendingCount: number;
  averageRating: number | null;
  banned: boolean;
};

type Ban = { userId: string; name: string; email: string; bannedAt: string };
type ManagedPost = {
  id: string;
  title: string;
  slug: string;
  authorName: string;
  authorUserId: string | null;
  status: "draft" | "published";
  updatedAt: string;
};

function dateLabel(value: string) {
  return `${new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(new Date(value))} UTC`;
}

export function WritingQueues({
  requests,
  submissions,
  participants,
  bans,
  posts,
}: {
  requests: QueueRequest[];
  submissions: QueueRequest[];
  participants: Participant[];
  bans: Ban[];
  posts: ManagedPost[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [postBusy, setPostBusy] = useState<string | null>(null);

  async function act(action: string, requestId?: string, userId?: string) {
    const key = requestId ?? userId ?? action;
    setBusy(key);
    setError(null);
    try {
      const response = await fetch("/api/admin/writing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, requestId, userId }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setError(typeof data?.error === "string" ? data.error : "Unable to update this participant.");
        return;
      }
      router.refresh();
    } catch {
      setError("Could not reach the writing queue. Check your connection and try again.");
    } finally {
      setBusy(null);
    }
  }

  async function togglePostVisibility(post: ManagedPost) {
    setPostBusy(post.id);
    setError(null);
    try {
      const response = await fetch(`/api/posts/${post.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: post.status === "published" ? "draft" : "published" }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setError(typeof data?.error === "string" ? data.error : "Unable to update post visibility.");
        return;
      }
      router.refresh();
    } catch {
      setError("Could not update post visibility. Check your connection and try again.");
    } finally {
      setPostBusy(null);
    }
  }

  function QueueCard({ item, kind }: { item: QueueRequest; kind: "access" | "publish" }) {
    return (
      <article className="card min-w-0 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="break-words font-semibold text-slate-100">
              {kind === "publish" ? item.draft?.title || "Untitled submission" : item.name}
            </h3>
            {kind === "publish" ? <p className="mt-1 text-sm text-slate-400">By {item.draft?.authorName || item.name}</p> : null}
            <p className="mt-2 break-all text-sm text-slate-400">{item.email}</p>
          </div>
          <span className="chip shrink-0 border-ocean-400/30 bg-ocean-400/10 text-ocean-200">
            {kind === "publish" ? item.draft?.topic : "Access request"}
          </span>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          {kind === "publish" && item.submittedAt
            ? `Submitted ${dateLabel(item.submittedAt)}`
            : `Requested ${dateLabel(item.requestedAt)}`}
        </p>
        {kind === "publish" && item.draft ? (
          <details className="mt-4 rounded-xl border border-white/[0.06] bg-black/10">
            <summary className="cursor-pointer px-4 py-3 text-sm font-medium text-ocean-200">
              Preview post
            </summary>
            <div className="max-h-[65vh] overflow-y-auto border-t border-white/[0.06] p-4">
              <p className="text-sm text-slate-400">{item.draft.excerpt}</p>
              <Markdown>{item.draft.content}</Markdown>
            </div>
          </details>
        ) : null}
        <div className="mt-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          {kind === "access" ? (
            <button
              type="button"
              disabled={busy === item.id}
              onClick={() => act("approve", item.id)}
              className="btn min-h-11 w-full sm:w-auto"
            >Approve</button>
          ) : (
            <button
              type="button"
              disabled={busy === item.id}
              onClick={() => act("publish", item.id)}
              className="btn min-h-11 w-full sm:w-auto"
            >Publish</button>
          )}
          <button
            type="button"
            disabled={busy === item.id}
            onClick={() => act("decline", item.id)}
            className="btn-danger min-h-11 w-full sm:w-auto"
          >Decline</button>
          <button
            type="button"
            disabled={busy === item.id}
            onClick={() => act("cancel", item.id)}
            className="btn-ghost col-span-2 min-h-11 w-full sm:col-span-1 sm:w-auto"
          >Cancel</button>
          <button
            type="button"
            disabled={busy === item.id}
            onClick={() => act("ban", item.id)}
            className="btn-ghost col-span-2 min-h-11 w-full sm:col-span-1 sm:w-auto"
          >Ban participant</button>
          {kind === "publish" ? (
            <Link
              href={`/admin/requests/${item.id}/edit`}
              className="btn-ghost col-span-2 min-h-11 w-full sm:col-span-1 sm:w-auto"
            >Edit submission</Link>
          ) : null}
        </div>
      </article>
    );
  }

  return (
    <div className="space-y-5 md:space-y-6">
      {error ? <p role="alert" className="rounded-xl border border-rose-400/20 bg-rose-400/5 p-4 text-sm text-rose-300">{error}</p> : null}

      <section aria-labelledby="access-queue" className="rounded-2xl border border-ocean-400/20 bg-trench/55 p-4 shadow-lg shadow-black/10 sm:p-6">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-white/[0.08] pb-4">
          <div>
            <h2 id="access-queue" className="text-xl font-semibold">Writing access requests</h2>
            <p className="mt-1 text-sm text-slate-500">Oldest requests appear first.</p>
          </div>
          <span className="chip border-white/10 text-slate-400">{requests.length} pending</span>
        </div>
        {requests.length ? (
          <div className="grid gap-3">{requests.map((item) => <QueueCard key={item.id} item={item} kind="access" />)}</div>
        ) : <p className="rounded-xl border border-dashed border-white/[0.1] bg-black/10 px-4 py-8 text-center text-sm text-slate-500">No writing access requests.</p>}
      </section>

      <section aria-labelledby="publish-queue" className="rounded-2xl border border-ocean-400/20 bg-trench/55 p-4 shadow-lg shadow-black/10 sm:p-6">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-white/[0.08] pb-4">
          <div>
            <h2 id="publish-queue" className="text-xl font-semibold">Publish requests</h2>
            <p className="mt-1 text-sm text-slate-500">Review, preview, then publish, decline, or cancel.</p>
          </div>
          <span className="chip border-white/10 text-slate-400">{submissions.length} pending</span>
        </div>
        {submissions.length ? (
          <div className="grid gap-3">{submissions.map((item) => <QueueCard key={item.id} item={item} kind="publish" />)}</div>
        ) : <p className="rounded-xl border border-dashed border-white/[0.1] bg-black/10 px-4 py-8 text-center text-sm text-slate-500">No posts are waiting for publication.</p>}
      </section>

      <section aria-labelledby="manage-posts" className="rounded-2xl border border-ocean-400/20 bg-trench/55 p-4 shadow-lg shadow-black/10 sm:p-6">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-white/[0.08] pb-4">
          <div>
            <h2 id="manage-posts" className="text-xl font-semibold">Manage posts</h2>
            <p className="mt-1 text-sm text-slate-500">Edit any post, hide it from readers, restore it, or delete it.</p>
          </div>
          <span className="chip border-white/10 text-slate-400">{posts.length} total</span>
        </div>
        {posts.length ? (
          <div className="grid gap-3 md:grid-cols-2">
            {posts.map((post) => (
              <article key={post.id} className="card min-w-0 p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="break-words font-semibold text-slate-100">{post.title}</h3>
                    <p className="mt-1 break-all text-sm text-slate-400">By {post.authorName}</p>
                  </div>
                  <span className={`chip ${post.status === "published" ? "border-emerald-400/30 text-emerald-300" : "border-amber-400/30 text-amber-300"}`}>
                    {post.status === "published" ? "Visible" : "Hidden"}
                  </span>
                </div>
                <p className="mt-3 text-xs text-slate-500">Updated {dateLabel(post.updatedAt)}</p>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <Link href={`/admin/posts/${post.id}/edit`} className="btn-ghost min-h-11 w-full">
                    Edit post
                  </Link>
                  <button
                    type="button"
                    disabled={postBusy === post.id}
                    onClick={() => togglePostVisibility(post)}
                    className="btn-ghost min-h-11 w-full"
                  >
                    {postBusy === post.id ? "Updating…" : post.status === "published" ? "Hide post" : "Restore post"}
                  </button>
                  <Link
                    href={`/blog/${post.slug}`}
                    target="_blank"
                    className={`btn-ghost col-span-2 min-h-11 w-full ${post.status !== "published" ? "pointer-events-none opacity-50" : ""}`}
                    aria-disabled={post.status !== "published"}
                    tabIndex={post.status !== "published" ? -1 : undefined}
                  >
                    View published post
                  </Link>
                  <div className="col-span-2 flex justify-end">
                    <DeleteButton id={post.id} redirectTo="/admin/requests" />
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-white/[0.1] bg-black/10 px-4 py-8 text-center text-sm text-slate-500">No posts have been created yet.</p>
        )}
      </section>

      <section aria-labelledby="participant-list" className="rounded-2xl border border-ocean-400/20 bg-trench/55 p-4 shadow-lg shadow-black/10 sm:p-6">
        <div className="mb-5 border-b border-white/[0.08] pb-4">
          <h2 id="participant-list" className="text-xl font-semibold">Verified participants</h2>
          <p className="mt-1 text-sm text-slate-500">Contributors with approved writing access and their post performance.</p>
        </div>
        {participants.length ? (
          <div className="grid gap-3 md:grid-cols-2">
            {participants.map((person) => (
              <article key={person.userId} className="card min-w-0 p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="break-words font-semibold text-slate-100">{person.name}</h3>
                    <p className="mt-1 break-all text-sm text-slate-400">{person.email}</p>
                  </div>
                  <span className={`chip ${person.banned ? "border-rose-400/30 text-rose-300" : "border-emerald-400/30 text-emerald-300"}`}>
                    {person.banned ? "Banned" : "Verified"}
                  </span>
                </div>
                <dl className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-black/10 p-3 text-center">
                  <div><dt className="text-[11px] text-slate-500">Published</dt><dd className="mt-1 font-semibold text-slate-200">{person.publishedCount}</dd></div>
                  <div><dt className="text-[11px] text-slate-500">Pending</dt><dd className="mt-1 font-semibold text-slate-200">{person.pendingCount}</dd></div>
                  <div><dt className="text-[11px] text-slate-500">Avg. review</dt><dd className="mt-1 font-semibold text-slate-200">{person.averageRating?.toFixed(1) ?? "—"}</dd></div>
                </dl>
                {person.banned ? (
                  <button
                    type="button"
                    disabled={busy === person.userId}
                    onClick={() => act("unban", undefined, person.userId)}
                    className="btn-ghost mt-4 min-h-11 w-full"
                  >Unban participant</button>
                ) : (
                  <button
                    type="button"
                    disabled={busy === person.requestId}
                    onClick={() => act("ban", person.requestId)}
                    className="btn-danger mt-4 min-h-11 w-full"
                  >Ban participant</button>
                )}
              </article>
            ))}
          </div>
        ) : <p className="rounded-xl border border-dashed border-white/[0.1] bg-black/10 px-4 py-8 text-center text-sm text-slate-500">No approved participants yet.</p>}
      </section>

      {bans.length ? (
        <section aria-labelledby="banned-list" className="rounded-2xl border border-rose-400/20 bg-rose-950/10 p-4 shadow-lg shadow-black/10 sm:p-6">
          <div className="mb-5 border-b border-rose-400/10 pb-4">
            <h2 id="banned-list" className="text-xl font-semibold">Banned accounts</h2>
            <p className="mt-1 text-sm text-slate-500">Unban an account to restore its ability to request writing access.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {bans.map((ban) => (
              <article key={ban.userId} className="card flex min-w-0 flex-wrap items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="break-words font-medium text-slate-200">{ban.name}</p>
                  <p className="break-all text-sm text-slate-500">{ban.email}</p>
                </div>
                <button
                  type="button"
                  disabled={busy === ban.userId}
                  onClick={() => act("unban", undefined, ban.userId)}
                  className="btn-ghost min-h-11"
                >Unban</button>
              </article>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
