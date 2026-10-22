import { NextResponse } from "next/server";
import { data } from "@/lib/data";
import { getAdminIdentity } from "@/lib/auth";
import {
  ADMIN_SESSION_COOKIE,
  ADMIN_SESSION_SECONDS,
  createAdminSessionToken,
  hashAdminOtp,
} from "@/lib/admin-session";

export const runtime = "nodejs";

function isSameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  return origin === new URL(req.url).origin;
}

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });

  const identity = await getAdminIdentity();
  if (!identity) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json().catch(() => null) as { code?: unknown } | null;
  const code = typeof body?.code === "string" ? body.code.trim().toUpperCase() : "";
  if (!/^[A-Z0-9]{6}$/.test(code)) {
    return NextResponse.json({ error: "Enter the six-character code from your email." }, { status: 400 });
  }

  let codeHash: string;
  try {
    codeHash = hashAdminOtp(identity.userId, code);
  } catch {
    return NextResponse.json({ error: "Admin email verification is not configured." }, { status: 503 });
  }

  const verified = await data.consumeAdminOtp(identity.userId, codeHash);
  if (!verified) {
    return NextResponse.json({ error: "That code is invalid or expired." }, { status: 400 });
  }

  let token: string;
  try {
    token = createAdminSessionToken({
      sub: identity.userId,
      email: identity.email,
      sid: identity.sessionId,
    });
  } catch {
    return NextResponse.json({ error: "Admin session signing is not configured." }, { status: 503 });
  }

  const response = NextResponse.json({ ok: true, expiresInSeconds: ADMIN_SESSION_SECONDS }, {
    headers: { "Cache-Control": "no-store" },
  });
  response.cookies.set(ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: ADMIN_SESSION_SECONDS,
    expires: new Date(Date.now() + ADMIN_SESSION_SECONDS * 1000),
  });
  return response;
}
