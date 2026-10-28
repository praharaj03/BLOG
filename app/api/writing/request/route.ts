import { NextResponse } from "next/server";
import { getAdminContext, getIdentity } from "@/lib/auth";
import { postInput } from "@/lib/validators";
import {
  getMyWritingRequest,
  isWritingBanned,
  requestWritingAccess,
  saveWritingDraft,
  withdrawWritingRequest,
} from "@/lib/writing";

export async function GET() {
  if (await getAdminContext()) {
    return NextResponse.json({ error: "Admins publish posts directly from the admin editor." }, { status: 403 });
  }
  const identity = await getIdentity();
  if (!identity) return NextResponse.json({ error: "Sign in to view your writing request." }, { status: 401 });
  const [request, banned] = await Promise.all([
    getMyWritingRequest(identity.userId),
    isWritingBanned(identity.userId),
  ]);
  return NextResponse.json({ request, banned, email: identity.email });
}

export async function POST() {
  if (await getAdminContext()) {
    return NextResponse.json({ error: "Admins do not need writing access approval." }, { status: 403 });
  }
  const identity = await getIdentity();
  if (!identity) return NextResponse.json({ error: "Sign in to request writing access." }, { status: 401 });
  try {
    const id = await requestWritingAccess(identity);
    return NextResponse.json({ id }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to create your request.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function PATCH(req: Request) {
  if (await getAdminContext()) {
    return NextResponse.json({ error: "Admins publish posts directly from the admin editor." }, { status: 403 });
  }
  const identity = await getIdentity();
  if (!identity) return NextResponse.json({ error: "Sign in to update your submission." }, { status: 401 });

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || !("action" in body) || !("post" in body)) {
    return NextResponse.json({ error: "Invalid submission." }, { status: 400 });
  }
  const action = body.action;
  if (action !== "save" && action !== "submit") {
    return NextResponse.json({ error: "Invalid submission action." }, { status: 400 });
  }
  const parsed = postInput.safeParse(body.post);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const participantComment = typeof body.participantComment === "string" ? body.participantComment : undefined;
  try {
    const request = await saveWritingDraft(identity.userId, parsed.data, action === "submit", participantComment);
    return NextResponse.json({ request });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to save your submission.";
    return NextResponse.json({ error: message }, { status: 403 });
  }
}

export async function DELETE() {
  if (await getAdminContext()) {
    return NextResponse.json({ error: "Admins do not have participant writing requests." }, { status: 403 });
  }
  const identity = await getIdentity();
  if (!identity) return NextResponse.json({ error: "Sign in to withdraw your request." }, { status: 401 });
  const request = await withdrawWritingRequest(identity.userId);
  if (!request) {
    return NextResponse.json({ error: "This request can no longer be withdrawn." }, { status: 409 });
  }
  return NextResponse.json({ ok: true });
}
