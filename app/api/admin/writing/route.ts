import { NextResponse } from "next/server";
import { getAdminContext } from "@/lib/auth";
import { isObjectId } from "@/lib/utils";
import { postInput } from "@/lib/validators";
import { actOnWritingRequest, unbanWritingParticipant, updateSubmittedWriting } from "@/lib/writing";

export async function POST(req: Request) {
  if (!(await getAdminContext())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || !("action" in body)) {
    return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  }

  if (
    body.action === "update-submission" &&
    typeof body.requestId === "string" &&
    isObjectId(body.requestId)
  ) {
    const parsed = postInput.safeParse(body.post);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }
    try {
      const request = await updateSubmittedWriting(body.requestId, parsed.data);
      return NextResponse.json({ request });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to update this submission.";
      return NextResponse.json({ error: message }, { status: 409 });
    }
  }

  if (body.action === "unban" && typeof body.userId === "string" && body.userId.length <= 256) {
    const removed = await unbanWritingParticipant(body.userId);
    return removed
      ? NextResponse.json({ ok: true })
      : NextResponse.json({ error: "Participant is not banned." }, { status: 404 });
  }

  const actions = ["approve", "decline", "cancel", "publish", "ban"] as const;
  if (
    typeof body.requestId !== "string" ||
    !isObjectId(body.requestId) ||
    !actions.includes(body.action as (typeof actions)[number])
  ) {
    return NextResponse.json({ error: "Invalid request action." }, { status: 400 });
  }
  try {
    const result = await actOnWritingRequest(body.requestId, body.action);
    if (!result) return NextResponse.json({ error: "Request not found." }, { status: 404 });
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to update this request.";
    return NextResponse.json({ error: message }, { status: 409 });
  }
}
