"use client";

import { useState } from "react";
import { useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { authError } from "./auth-error";

export function AccountSettings({ firstName: initialFirst, lastName: initialLast }: { firstName: string; lastName: string }) {
  const { user } = useUser();
  const router = useRouter();
  const [firstName, setFirstName] = useState(initialFirst);
  const [lastName, setLastName] = useState(initialLast);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  return <form className="card mt-8 space-y-5 p-5 sm:p-8" onSubmit={async (event) => {
    event.preventDefault();
    if (!user || busy) return;
    setBusy(true); setError(""); setSaved(false);
    try { await user.update({ firstName: firstName.trim(), lastName: lastName.trim() }); setSaved(true); router.refresh(); }
    catch (cause) { setError(authError(cause)); }
    finally { setBusy(false); }
  }}>
    {user?.imageUrl ? <Image src={user.imageUrl} alt="Your profile" unoptimized width={64} height={64} className="rounded-full ring-1 ring-ocean-400/30" /> : null}
    <p className="text-sm text-slate-400">Your profile name is used when you comment, review, and contribute posts.</p>
    <fieldset disabled={!user || busy} className="grid min-w-0 gap-4 sm:grid-cols-2">
      <label className="text-sm text-slate-300" htmlFor="profile-first">First name<input id="profile-first" autoComplete="given-name" value={firstName} onChange={(event) => setFirstName(event.target.value)} maxLength={120} required className="input mt-2" /></label>
      <label className="text-sm text-slate-300" htmlFor="profile-last">Last name<input id="profile-last" autoComplete="family-name" value={lastName} onChange={(event) => setLastName(event.target.value)} maxLength={120} className="input mt-2" /></label>
    </fieldset>
    <p className="break-all text-sm text-slate-400">Email: <span className="text-slate-200">{user?.primaryEmailAddress?.emailAddress}</span></p>
    {error ? <p role="alert" className="text-sm text-rose-300">{error}</p> : null}
    {saved ? <p role="status" className="text-sm text-ocean-300">Profile saved.</p> : null}
    <button className="btn" disabled={!user || busy}>{busy ? "Saving…" : "Save profile"}</button>
  </form>;
}
