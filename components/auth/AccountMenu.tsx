"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useClerk, useUser } from "@clerk/nextjs";
import { LogOut, UserRound } from "lucide-react";
import { useSignInRedirect } from "./useSignInRedirect";
import { authError } from "./auth-error";

export function AccountMenu() {
  const { isLoaded, user } = useUser();
  const clerk = useClerk();
  const signIn = useSignInRedirect();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => { if (!container.current?.contains(event.target as Node)) setOpen(false); };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") { setOpen(false); trigger.current?.focus(); } };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); };
  }, [open]);
  if (!isLoaded) return <span aria-hidden="true" className="h-9 w-9 rounded-full bg-white/5" />;
  if (!user) return <button type="button" onClick={signIn} className="btn-ghost !px-3 sm:!px-4">Sign in</button>;
  const name = user.fullName || user.username || "Reader";
  return <div ref={container} className="relative" onBlur={(event) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }}>
    <button ref={trigger} type="button" aria-label="Open account options" aria-expanded={open} aria-controls="account-options"
      onClick={() => setOpen((current) => !current)} className="grid h-9 w-9 place-items-center overflow-hidden rounded-full border border-ocean-400/30 bg-ocean-900 text-sm text-ocean-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ocean-400">
      {user.imageUrl ? <Image src={user.imageUrl} width={36} height={36} unoptimized alt="" /> : name.charAt(0)}
    </button>
    {open ? <div id="account-options" className="absolute right-0 z-50 mt-3 w-64 rounded-2xl border border-white/10 bg-trench p-2 shadow-2xl shadow-black/40">
      <div className="border-b border-white/[0.08] px-3 py-3"><p className="truncate text-sm font-medium text-slate-100">{name}</p><p className="mt-1 truncate text-xs text-slate-400">{user.primaryEmailAddress?.emailAddress}</p></div>
      <Link href="/account" onClick={() => setOpen(false)} className="mt-1 flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-slate-300 hover:bg-white/5 hover:text-ocean-200"><UserRound size={16} /> Account settings</Link>
      <button type="button" disabled={busy} onClick={async () => {
        setBusy(true); setError("");
        try { await clerk.signOut({ redirectUrl: "/" }); }
        catch (cause) { setError(authError(cause)); setBusy(false); }
      }} className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-slate-300 hover:bg-white/5 hover:text-ocean-200 disabled:opacity-50"><LogOut size={16} />{busy ? "Signing out…" : "Sign out"}</button>
      {error ? <p role="alert" className="px-3 py-2 text-xs text-rose-300">{error}</p> : null}
    </div> : null}
  </div>;
}
