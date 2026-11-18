"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useClerk } from "@clerk/nextjs";
import { Loader2 } from "lucide-react";
import { authHref } from "@/lib/auth-navigation";
import { AuthShell } from "./AuthShell";
import { authError } from "./auth-error";

export function OAuthCallback({ redirectTo }: { redirectTo: string }) {
  const clerk = useClerk();
  const started = useRef(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!clerk.loaded || started.current) return;
    started.current = true;
    const signInUrl = authHref("/sign-in", redirectTo);
    const signUpUrl = authHref("/sign-up", redirectTo);
    void clerk.handleRedirectCallback({ signInUrl, signUpUrl, continueSignUpUrl: `${signUpUrl}&continue=1`,
      firstFactorUrl: `${signInUrl}&resume=1`, secondFactorUrl: `${signInUrl}&resume=1`,
      signInForceRedirectUrl: redirectTo, signUpForceRedirectUrl: redirectTo,
    }).catch((cause: unknown) => setError(authError(cause)));
  }, [clerk, clerk.loaded, redirectTo]);
  return <AuthShell><h1 className="text-2xl font-semibold">Finishing sign-in</h1>
    {error ? <><p role="alert" className="mt-4 text-sm text-rose-300">{error}</p><Link href={authHref("/sign-in", redirectTo)} className="btn mt-6">Try again</Link></> :
      <p role="status" className="mt-4 flex items-center gap-2 text-sm text-slate-400"><Loader2 size={16} className="animate-spin" /> Connecting your account…</p>}
    <div id="clerk-captcha" data-cl-theme="dark" />
  </AuthShell>;
}
