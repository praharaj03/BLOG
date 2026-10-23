"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatDate } from "@/lib/utils";

type RequestInfo = {
  id: string;
  name: string;
  email: string;
  status: string;
  requestedAt: string;
};

const statusCopy: Record<string, string> = {
  requested: "Your request is waiting for admin approval.",
  writing: "You’re approved. Your writing space is ready.",
  submitted: "Your post is in the publish queue.",
  published: "Your post has been published.",
  declined: "Your request was declined.",
  withdrawn: "You withdrew your request.",
  cancelled: "This writing request was cancelled.",
};

export function RequestPanel({
  name,
  email,
  request,
  banned,
}: {
  name: string;
  email: string;
  request: RequestInfo | null;
  banned: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(method: "POST" | "DELETE") {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/writing/request", { method });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setError(typeof data?.error === "string" ? data.error : "Unable to update your request.");
        return;
      }
      router.refresh();
    } catch {
      setError("Could not reach the request service. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card mx-auto mt-8 max-w-2xl p-5 sm:p-8">
      {banned ? (
        <>
          <h2 className="text-xl font-semibold">Writing access unavailable</h2>
          <p className="mt-3 text-sm leading-6 text-slate-400">
            This account can’t create new writing requests or edit submissions.
          </p>
        </>
      ) : request ? (
        <>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold">Your writing request</h2>
              <p className="mt-2 break-all text-sm text-slate-400">{email || request.email}</p>
            </div>
            <span className="chip border-ocean-400/30 bg-ocean-400/10 text-ocean-200">{request.status}</span>
          </div>
          <p className="mt-5 text-sm leading-6 text-slate-300">{statusCopy[request.status] ?? "Request status updated."}</p>
          <p className="mt-2 text-xs text-slate-500">Requested {formatDate(request.requestedAt)}</p>
          {request.status === "writing" ? (
            <a href="/request/write" className="btn mt-6 w-full sm:w-auto">Open writing editor</a>
          ) : null}
          {["requested", "writing"].includes(request.status) ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => send("DELETE")}
              className="btn-danger mt-6 w-full sm:ml-3 sm:w-auto"
            >
              {busy ? "Withdrawing…" : "Withdraw request"}
            </button>
          ) : null}
        </>
      ) : (
        <>
          <h2 className="text-xl font-semibold">Request to write a blog</h2>
          <p className="mt-3 text-sm leading-6 text-slate-400">
            Request permission to write a post. The admin reviews requests in the order they arrive.
          </p>
          <div className="mt-5 grid gap-3 rounded-xl border border-white/[0.06] bg-black/10 p-4 text-sm sm:grid-cols-2">
            <p><span className="text-slate-500">Name:</span> <span className="text-slate-200">{name}</span></p>
            <p className="break-all"><span className="text-slate-500">Email:</span> <span className="text-slate-200">{email || "Verified email required"}</span></p>
          </div>
          {!email ? <p className="mt-3 text-sm text-amber-300">Add and verify an email address in your account before requesting access.</p> : null}
          <button
            type="button"
            disabled={busy || !email}
            onClick={() => send("POST")}
            className="btn mt-6 w-full sm:w-auto"
          >
            {busy ? "Sending request…" : "Request writing access"}
          </button>
        </>
      )}
      {error ? <p role="alert" className="mt-4 text-sm text-rose-400">{error}</p> : null}
    </section>
  );
}
