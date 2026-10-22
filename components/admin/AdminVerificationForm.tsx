"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Loader2, MailCheck, ShieldCheck } from "lucide-react";

export function AdminVerificationForm({ email }: { email: string }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [resendIn, setResendIn] = useState(0);
  const [busy, setBusy] = useState<"send" | "verify" | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (resendIn <= 0) return;
    const timeout = window.setTimeout(() => setResendIn((seconds) => Math.max(0, seconds - 1)), 1000);
    return () => window.clearTimeout(timeout);
  }, [resendIn]);

  async function sendCode() {
    setBusy("send");
    setError(null);
    try {
      const response = await fetch("/api/admin/verification/request", { method: "POST" });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error || "Could not send a verification code.");
      setSent(true);
      setResendIn(result.resendAfterSeconds || 60);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send a verification code.");
    } finally {
      setBusy(null);
    }
  }

  async function verifyCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy("verify");
    setError(null);
    try {
      const response = await fetch("/api/admin/verification/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error || "Could not verify this code.");
      router.replace("/admin");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not verify this code.");
      setBusy(null);
    }
  }

  return (
    <section className="card w-full max-w-md p-6 sm:p-8">
      <div className="grid size-12 place-items-center rounded-2xl border border-ocean-400/20 bg-ocean-400/10 text-ocean-300">
        {sent ? <MailCheck size={22} /> : <ShieldCheck size={22} />}
      </div>
      <p className="mt-6 text-xs font-semibold uppercase tracking-[0.16em] text-ocean-300">Admin verification</p>
      <h1 className="mt-2 font-serif text-2xl font-semibold text-slate-50">Verify your email</h1>
      <p className="mt-3 text-sm leading-6 text-slate-400">
        {sent
          ? <>Enter the six-character code sent to <span className="text-slate-200">{email}</span>. It expires in 10 minutes.</>
          : <>A one-time code will be sent to <span className="text-slate-200">{email}</span> before admin access is granted.</>}
      </p>

      {!sent ? (
        <button type="button" onClick={sendCode} disabled={busy !== null} className="btn mt-6 w-full">
          {busy === "send" ? <Loader2 size={16} className="animate-spin" /> : <MailCheck size={16} />}
          Send verification code
        </button>
      ) : (
        <form onSubmit={verifyCode} className="mt-6 space-y-4">
          <label className="block">
            <span className="sr-only">Six-character verification code</span>
            <input
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/[^a-z0-9]/gi, "").toUpperCase().slice(0, 6))}
              autoComplete="one-time-code"
              autoCapitalize="characters"
              inputMode="text"
              pattern="[A-Za-z0-9]{6}"
              maxLength={6}
              required
              autoFocus
              placeholder="ABC123"
              aria-label="Six-character verification code"
              className="input text-center font-mono text-xl tracking-[0.35em] uppercase"
            />
          </label>
          <button type="submit" disabled={busy !== null || code.length !== 6} className="btn w-full">
            {busy === "verify" ? <Loader2 size={16} className="animate-spin" /> : <ShieldCheck size={16} />}
            Verify and continue
          </button>
          <button type="button" onClick={sendCode} disabled={busy !== null || resendIn > 0} className="btn-ghost w-full">
            {resendIn > 0 ? `Resend code in ${resendIn}s` : "Send a new code"}
          </button>
        </form>
      )}
      {error ? <p role="alert" className="mt-4 text-sm text-rose-300">{error}</p> : null}
      <p className="mt-5 border-t border-white/[0.06] pt-4 text-xs leading-5 text-slate-600">
        Admin verification stays active for up to 72 hours in this signed-in session.
      </p>
    </section>
  );
}
