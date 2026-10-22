import { randomInt } from "node:crypto";
import { NextResponse } from "next/server";
import { data } from "@/lib/data";
import { getAdminIdentity } from "@/lib/auth";
import { hashAdminOtp } from "@/lib/admin-session";
import { createAdminVerificationEmail } from "@/lib/email/admin-verification";

export const runtime = "nodejs";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_LIFETIME_MS = 10 * 60 * 1000;

function isSameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  return origin === new URL(req.url).origin;
}

function createCode(): string {
  return Array.from({ length: 6 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("");
}

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });

  const identity = await getAdminIdentity();
  if (!identity) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.ADMIN_OTP_FROM?.trim();
  if (!apiKey || !from || !process.env.ADMIN_SESSION_SECRET) {
    return NextResponse.json({ error: "Admin email verification is not configured." }, { status: 503 });
  }

  const code = createCode();
  const now = new Date();
  let codeHash: string;
  try {
    codeHash = hashAdminOtp(identity.userId, code);
  } catch {
    return NextResponse.json({ error: "Admin email verification is not configured." }, { status: 503 });
  }
  const result = await data.issueAdminOtp(
    identity.userId,
    identity.email,
    codeHash,
    new Date(now.getTime() + CODE_LIFETIME_MS),
    now,
  );
  if (result === "cooldown") {
    return NextResponse.json({ error: "Wait 60 seconds before requesting another code." }, { status: 429 });
  }
  if (result === "rate_limited") {
    return NextResponse.json({ error: "Too many codes requested. Try again in an hour." }, { status: 429 });
  }

  const email = createAdminVerificationEmail(code);
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: [identity.email],
      subject: email.subject,
      text: email.text,
      html: email.html,
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  }).catch(() => null);

  if (!response?.ok) {
    console.error("Admin verification email delivery failed", { status: response?.status });
    return NextResponse.json({ error: "Could not send the verification email. Try again after 60 seconds." }, { status: 502 });
  }

  return NextResponse.json({ ok: true, expiresInSeconds: 600, resendAfterSeconds: 60 }, {
    headers: { "Cache-Control": "no-store" },
  });
}
