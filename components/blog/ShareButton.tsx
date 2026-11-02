"use client";

import { useRef, useState } from "react";
import { Check, Copy, Share2, X } from "lucide-react";

export function ShareButton({ token }: { token: string }) {
  const [open, setOpen] = useState(false);
  const [shareUrl, setShareUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function copyLink(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      const fallback = document.createElement("textarea");
      fallback.value = url;
      fallback.setAttribute("readonly", "");
      fallback.style.position = "fixed";
      fallback.style.opacity = "0";
      document.body.appendChild(fallback);
      fallback.select();
      const success = document.execCommand("copy");
      fallback.remove();
      setCopied(success);
    }
  }

  function openShare() {
    const url = `${window.location.origin}/read/${token}`;
    setShareUrl(url);
    setOpen(true);
    setCopied(false);
    void copyLink(url);
  }

  return (
    <div className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => open ? setOpen(false) : openShare()}
        className="inline-flex items-center gap-2 rounded-full border border-white/10 px-4 py-2.5 text-sm text-slate-300 transition hover:-translate-y-0.5 hover:border-ocean-400/40 hover:bg-ocean-400/[0.06] hover:text-ocean-200 active:translate-y-0"
      >
        <Share2 size={16} /> Share
      </button>
      {open ? (
        <div role="dialog" aria-label="Share this post" className="absolute bottom-full left-0 z-20 mb-3 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-white/10 bg-[#0c110e] p-4 shadow-2xl shadow-black/50 animate-rise">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-slate-100">Share this post</p>
              <p role="status" aria-live="polite" className="mt-1 text-xs text-ocean-300">{copied ? "Link copied to clipboard" : "Copy this link to share"}</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close share options" className="rounded-full p-1.5 text-slate-500 transition hover:bg-white/[0.06] hover:text-slate-200"><X size={15} /></button>
          </div>
          <div className="mt-3 flex min-w-0 gap-2">
            <input
              ref={inputRef}
              type="text"
              readOnly
              value={shareUrl}
              aria-label="Post share link"
              onFocus={(event) => event.currentTarget.select()}
              className="min-w-0 flex-1 rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-xs text-slate-300 outline-none focus:border-ocean-400/50"
            />
            <button type="button" onClick={() => void copyLink(shareUrl)} aria-label="Copy post link" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-ocean-500/15 text-ocean-200 transition hover:bg-ocean-500/25">
              {copied ? <Check size={16} /> : <Copy size={16} />}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
