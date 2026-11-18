"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useAuth, useClerk, useSignIn, useSignUp } from "@clerk/nextjs";
import type { SignInResource, SignUpResource } from "@clerk/types";
import { ArrowRight, Loader2 } from "lucide-react";
import { authHref } from "@/lib/auth-navigation";
import { AuthShell } from "./AuthShell";
import { PasswordField } from "./PasswordField";
import { authError } from "./auth-error";

type Step = "details" | "sign-up-code" | "sign-in-code" | "second-factor" | "reset-email" | "reset-code";

export function AuthForm({ mode, redirectTo, completeSignUp = false, resume = false }: {
  mode: "sign-in" | "sign-up"; redirectTo: string; completeSignUp?: boolean; resume?: boolean;
}) {
  const { isLoaded: authLoaded, isSignedIn } = useAuth();
  const clerk = useClerk();
  const { isLoaded: signInLoaded, signIn } = useSignIn();
  const { isLoaded: signUpLoaded, signUp } = useSignUp();
  const [step, setStep] = useState<Step>("details");
  const [email, setEmail] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [secondStrategy, setSecondStrategy] = useState<"email_code" | "phone_code" | "totp" | "backup_code">("totp");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const inFlight = useRef(false);
  const resumed = useRef(false);
  const loaded = authLoaded && signInLoaded && signUpLoaded;
  const signingUp = mode === "sign-up";

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  async function run(action: () => Promise<void>) {
    if (!loaded || inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    try { await action(); }
    catch (cause) { setError(authError(cause)); }
    finally { inFlight.current = false; setBusy(false); }
  }

  async function activate(sessionId: string | null) {
    if (!sessionId) throw new Error("Your session could not be created. Please try again.");
    await clerk.setActive({ session: sessionId });
    window.location.assign(redirectTo);
  }

  async function finishSignIn(result: SignInResource) {
    if (result.status === "complete") return activate(result.createdSessionId);
    if (result.status === "needs_second_factor") {
      const factors = result.supportedSecondFactors ?? [];
      const factor = factors.find((item) => item.strategy === "email_code") ??
        factors.find((item) => item.strategy === "totp") ?? factors.find((item) => item.strategy === "phone_code") ??
        factors.find((item) => item.strategy === "backup_code");
      if (!factor) throw new Error("This account needs an additional verification method. Contact support for help.");
      if (factor.strategy === "email_code") await result.prepareSecondFactor({ strategy: "email_code", emailAddressId: factor.emailAddressId });
      if (factor.strategy === "phone_code") await result.prepareSecondFactor({ strategy: "phone_code", phoneNumberId: factor.phoneNumberId });
      setSecondStrategy(factor.strategy as typeof secondStrategy);
      setCode("");
      setStep("second-factor");
      setCooldown(30);
      return;
    }
    if (result.status === "needs_new_password") {
      setStep("reset-email");
      setPassword("");
      setNotice("Please reset your password to continue.");
      return;
    }
    throw new Error("Sign-in needs another step. Please try signing in with an email code.");
  }

  async function finishSignUp(result: SignUpResource) {
    if (result.status === "complete") return activate(result.createdSessionId);
    if (result.unverifiedFields.includes("email_address")) {
      await result.prepareEmailAddressVerification({ strategy: "email_code" });
      setCode(""); setStep("sign-up-code"); setCooldown(30);
      return;
    }
    throw new Error(`Please complete your account details${result.missingFields.length ? `: ${result.missingFields.map((field) => field.replaceAll("_", " ")).join(", ")}` : ""}.`);
  }

  useEffect(() => {
    if (!loaded || resumed.current) return;
    resumed.current = true;
    if (completeSignUp && signUp) {
      setEmail(signUp.emailAddress ?? "");
      setFirstName(signUp.firstName ?? "");
      setLastName(signUp.lastName ?? "");
    }
    if (resume && signIn) void run(async () => finishSignIn(signIn));
    // Resume only once after Clerk loads; subsequent resource changes come from form actions.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded]);

  async function sendSignInCode() {
    if (!signIn) return;
    const result = await signIn.create({ identifier: email.trim() });
    const factor = result.supportedFirstFactors?.find((item) => item.strategy === "email_code");
    if (!factor) throw new Error("Email code sign-in is unavailable for this account. Use your password or Google.");
    await result.prepareFirstFactor({ strategy: "email_code", emailAddressId: factor.emailAddressId });
    setCode(""); setStep("sign-in-code"); setCooldown(30);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await run(async () => {
      if (!signIn || !signUp) return;
      if (step === "sign-up-code") return finishSignUp(await signUp.attemptEmailAddressVerification({ code }));
      if (step === "sign-in-code") return finishSignIn(await signIn.attemptFirstFactor({ strategy: "email_code", code }));
      if (step === "second-factor") return finishSignIn(await signIn.attemptSecondFactor({ strategy: secondStrategy, code }));
      if (step === "reset-email") {
        await signIn.create({ strategy: "reset_password_email_code", identifier: email.trim() });
        setCode(""); setPassword(""); setStep("reset-code"); setCooldown(30);
        return;
      }
      if (step === "reset-code") return finishSignIn(await signIn.attemptFirstFactor({ strategy: "reset_password_email_code", code, password }));
      if (signingUp) {
        const details = { emailAddress: email.trim(), firstName: firstName.trim() || undefined, lastName: lastName.trim() || undefined,
          ...(password ? { password } : {}) };
        return finishSignUp(await (completeSignUp ? signUp.update(details) : signUp.create(details)));
      }
      return finishSignIn(await signIn.create({ identifier: email.trim(), password }));
    });
  }

  async function resend() {
    await run(async () => {
      if (!signIn || !signUp) return;
      if (step === "sign-up-code") await signUp.prepareEmailAddressVerification({ strategy: "email_code" });
      else if (step === "sign-in-code") { await sendSignInCode(); }
      else if (step === "reset-code") await signIn.create({ strategy: "reset_password_email_code", identifier: email.trim() });
      else if (step === "second-factor") await finishSignIn(signIn);
      setCooldown(30); setNotice("A new code is on its way.");
    });
  }

  const isCode = ["sign-up-code", "sign-in-code", "second-factor", "reset-code"].includes(step);
  const reset = step === "reset-email" || step === "reset-code";
  const title = isCode ? step === "reset-code" ? "Set a new password" : "Check your code" : reset ? "Forgot your password?" : signingUp ? "Join the conversation" : "Welcome back";
  const description = isCode ? step === "second-factor" && secondStrategy === "totp" ? "Enter the code from your authenticator app." : step === "second-factor" && secondStrategy === "backup_code" ? "Enter one of your saved backup codes." : `Enter the verification code sent to ${email || "your account"}.` : reset ? "We’ll email you a code to reset your password." : signingUp ? "Create an account to share your thoughts and stories." : "Sign in to keep reading, writing, and sharing.";

  if (isSignedIn) return <AuthShell><h1 className="text-2xl font-semibold">You’re signed in</h1>
    <p className="mt-3 text-sm text-slate-400">Your account is ready.</p><Link href={redirectTo} className="btn mt-6 w-full">Continue <ArrowRight size={16} /></Link></AuthShell>;

  return <AuthShell>
    <h1 className="text-2xl font-semibold">{title}</h1>
    <p className="mt-2 text-sm leading-6 text-slate-400">{description}</p>
    {!loaded ? <p role="status" className="mt-4 flex items-center gap-2 text-xs text-slate-400"><Loader2 size={14} className="animate-spin" aria-hidden="true" /> Loading sign-in…</p> : null}
    {step === "details" && !completeSignUp ? <>
      <button type="button" disabled={!loaded || busy} onClick={() => void run(async () => {
        const resource = signingUp ? signUp : signIn;
        await resource?.authenticateWithRedirect({ strategy: "oauth_google", redirectUrl: `/sso-callback?${new URLSearchParams({ redirect_url: redirectTo })}`, redirectUrlComplete: redirectTo });
      })} className="btn-ghost mt-7 w-full !rounded-xl !py-3">
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 48 48"><path fill="#4285f4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.5 9.5 0 0 1-4.1 6.2v5h6.6c3.9-3.6 6.1-8.8 6.1-14.9Z"/><path fill="#34a853" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.6-5c-1.8 1.2-4.1 1.9-6.9 1.9-5.3 0-9.9-3.6-11.5-8.4H5.7v5.2A20.4 20.4 0 0 0 24 44Z"/><path fill="#fbbc05" d="M12.5 27.6a12 12 0 0 1 0-7.2v-5.2H5.7a20 20 0 0 0 0 17.6Z"/><path fill="#ea4335" d="M24 12c3 0 5.6 1 7.7 3l5.8-5.7A19.4 19.4 0 0 0 24 4 20.4 20.4 0 0 0 5.7 15.2l6.8 5.2C14.1 15.6 18.7 12 24 12Z"/></svg>
        Continue with Google
      </button>
      <div className="my-6 flex items-center gap-3 text-xs text-slate-500"><span className="h-px flex-1 bg-white/10" />or with email<span className="h-px flex-1 bg-white/10" /></div>
    </> : null}
    <form onSubmit={submit} className="mt-6 space-y-5" aria-busy={busy}>
      <fieldset disabled={!loaded || busy} className="min-w-0 space-y-5 disabled:opacity-60">
        {!isCode ? <>
          {signingUp && !reset ? <div className="grid grid-cols-2 gap-3">
            <label className="text-sm text-slate-300" htmlFor="first-name">First name<input id="first-name" name="firstName" autoComplete="given-name" value={firstName} onChange={(event) => setFirstName(event.target.value)} className="input mt-2" maxLength={120} /></label>
            <label className="text-sm text-slate-300" htmlFor="last-name">Last name<input id="last-name" name="lastName" autoComplete="family-name" value={lastName} onChange={(event) => setLastName(event.target.value)} className="input mt-2" maxLength={120} /></label>
          </div> : null}
          <label htmlFor="email" className="block text-sm text-slate-300">Email address<input id="email" name="email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required className="input mt-2" placeholder="you@example.com" /></label>
        </> : <label htmlFor="code" className="block text-sm text-slate-300">Verification code<input key={step} id="code" name="code" type="text" inputMode={secondStrategy === "backup_code" && step === "second-factor" ? "text" : "numeric"} autoComplete="one-time-code" autoFocus value={code} onChange={(event) => setCode(event.target.value.trim())} required className="input mt-2 text-center font-mono text-xl tracking-[0.3em]" /></label>}
        {(step === "details" || step === "reset-code") ? <PasswordField value={password} onChange={setPassword} newPassword={signingUp || reset} label={reset ? "New password" : "Password"} required={!completeSignUp || Boolean(signUp?.missingFields.includes("password"))} /> : null}
        {!signingUp && step === "details" ? <div className="text-right"><button type="button" className="text-xs text-ocean-300 hover:text-ocean-200" onClick={() => { setStep("reset-email"); setError(""); setPassword(""); }}>Forgot password?</button></div> : null}
        {error ? <p role="alert" className="rounded-xl border border-rose-400/20 bg-rose-400/5 px-3 py-2.5 text-sm leading-6 text-rose-300">{error}</p> : null}
        {notice ? <p role="status" className="text-sm text-ocean-300">{notice}</p> : null}
        <button className="btn w-full !py-3" type="submit">{busy ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : null}
          {busy ? "Please wait…" : step === "reset-email" ? "Send reset code" : step === "reset-code" ? "Reset password" : isCode ? "Verify and continue" : signingUp ? "Create account" : "Sign in"}
          {!busy ? <ArrowRight size={16} aria-hidden="true" /> : null}
        </button>
      </fieldset>
      {!signingUp && step === "details" ? <button type="button" disabled={!loaded || busy} className="btn-ghost w-full !py-3" onClick={(event) => {
        const emailInput = event.currentTarget.form?.elements.namedItem("email") as HTMLInputElement | null;
        if (emailInput?.reportValidity()) void run(sendSignInCode);
      }}>Email me a sign-in code</button> : null}
      {isCode && (step !== "second-factor" || secondStrategy === "email_code" || secondStrategy === "phone_code") ? <p className="text-center text-xs text-slate-400">
        Didn’t receive a code? <button type="button" disabled={busy || cooldown > 0} onClick={resend} className="text-ocean-300 disabled:text-slate-500">{cooldown ? `Resend in ${cooldown}s` : "Resend code"}</button>
      </p> : null}
      {step !== "details" ? <button type="button" disabled={busy} onClick={() => { setStep("details"); setCode(""); setPassword(""); setError(""); setNotice(""); }} className="block w-full text-center text-xs text-slate-400 hover:text-ocean-200">Back to {signingUp ? "create account" : "sign in"}</button> : null}
      <div id="clerk-captcha" data-cl-theme="dark" />
    </form>
    <p className="mt-7 border-t border-white/[0.08] pt-5 text-center text-sm text-slate-400">
      {signingUp ? "Already have an account? " : "New here? "}<Link href={authHref(signingUp ? "/sign-in" : "/sign-up", redirectTo)} className="font-medium text-ocean-300 hover:text-ocean-200">{signingUp ? "Sign in" : "Create an account"}</Link>
    </p>
  </AuthShell>;
}
