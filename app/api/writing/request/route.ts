import { NextResponse } from "next/server";
import { getAdminContext, getIdentity } from "@/lib/auth";
import { postInput, writingDraftInput } from "@/lib/validators";
import {
  getMyWritingRequest,
  isWritingBanned,
  createWritingDraft,
  deleteWritingDraft,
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

export async function POST(req: Request) {
  if (await getAdminContext()) {
    return NextResponse.json({ error: "Admins do not need writing access approval." }, { status: 403 });
  }
  const identity = await getIdentity();
  if (!identity) return NextResponse.json({ error: "Sign in to request writing access." }, { status: 401 });
  const bodyText = await req.text();
  if (bodyText) {
    let body: unknown;
    try {
      body = JSON.parse(bodyText);
    } catch {
      return NextResponse.json({ error: "Invalid draft save request." }, { status: 400 });
    }
    if (!body || typeof body !== "object" || !("action" in body)) {
      return NextResponse.json({ error: "Invalid draft save request." }, { status: 400 });
    }
    if (body.action === "create-draft") {
      try {
        const draft = await createWritingDraft(identity.userId, identity.name);
        return NextResponse.json(draft, { status: 201 });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unable to create your draft.";
        return NextResponse.json({ error: message }, { status: 403 });
      }
    }
    if (body.action !== "save" || !("post" in body)) {
      return NextResponse.json({ error: "Invalid draft save request." }, { status: 400 });
    }
    const revision = "revision" in body ? body.revision : undefined;
    if (revision !== undefined && (typeof revision !== "number" || !Number.isSafeInteger(revision) || revision < 0)) {
      return NextResponse.json({ error: "Invalid draft revision." }, { status: 400 });
    }
    const parsed = writingDraftInput.safeParse(body.post);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }
    parsed.data.authorName = identity.name;
    try {
      const request = await saveWritingDraft(
        identity.userId,
        parsed.data,
        false,
        undefined,
        "draftId" in body && typeof body.draftId === "string" ? body.draftId : undefined,
        revision as number | undefined,
      );
      return NextResponse.json({ request, draftId: request.draftId, draftRevision: request.draftRevision });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to save your draft.";
      return NextResponse.json({ error: message }, { status: 403 });
    }
  }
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
  if (!body || typeof body !== "object" || !("action" in body)) {
    return NextResponse.json({ error: "Invalid submission." }, { status: 400 });
  }
  const action = body.action;
  if (action === "delete-draft" && typeof body.draftId === "string") {
    try {
      const removed = await deleteWritingDraft(identity.userId, body.draftId);
      return removed
        ? NextResponse.json({ ok: true })
        : NextResponse.json({ error: "Draft not found." }, { status: 404 });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to delete your draft.";
      return NextResponse.json({ error: message }, { status: 403 });
    }
  }
  if (!("post" in body)) return NextResponse.json({ error: "Invalid submission." }, { status: 400 });
  if (action !== "save" && action !== "submit") {
    return NextResponse.json({ error: "Invalid submission action." }, { status: 400 });
  }
  const parsed = action === "submit" ? postInput.safeParse(body.post) : writingDraftInput.safeParse(body.post);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  parsed.data.authorName = identity.name;
  const participantComment = typeof body.participantComment === "string" ? body.participantComment : undefined;
  const revision = body.revision;
  if (revision !== undefined && (typeof revision !== "number" || !Number.isSafeInteger(revision) || revision < 0)) {
    return NextResponse.json({ error: "Invalid draft revision." }, { status: 400 });
  }
  try {
    const request = await saveWritingDraft(
      identity.userId,
      parsed.data,
      action === "submit",
      participantComment,
      "draftId" in body && typeof body.draftId === "string" ? body.draftId : undefined,
      revision,
    );
    return NextResponse.json({ request, draftId: request.draftId, draftRevision: request.draftRevision });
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
