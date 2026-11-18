import { NextResponse } from "next/server";
import { getIdentity } from "@/lib/auth";
import { isObjectId } from "@/lib/utils";
import { commentInput } from "@/lib/validators";
import { getPostComments } from "@/lib/queries";
import { data } from "@/lib/data";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const { id } = await params;
  if (!isObjectId(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  if (!(await data.isPublishedPost(id))) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ comments: await getPostComments(id) });
}

export async function POST(req: Request, { params }: Ctx) {
  const identity = await getIdentity();
  if (!identity) return NextResponse.json({ error: "Sign in to comment" }, { status: 401 });

  const { id } = await params;
  if (!isObjectId(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  const parsed = commentInput.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const parentId = parsed.data.parentId ?? null;
  const result = await data.createComment(id, parentId, {
    userId: identity.userId,
    name: identity.name,
    imageUrl: identity.imageUrl,
  }, parsed.data.body);
  if ("error" in result && result.error === "post-not-found") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if ("error" in result && result.error === "parent-not-found") {
    return NextResponse.json({ error: "Parent comment not found" }, { status: 400 });
  }
  if ("error" in result && result.error === "nested-reply") {
    return NextResponse.json({ error: "Replies can only go one level deep" }, { status: 400 });
  }

  return NextResponse.json(
    { comment: result.comment },
    { status: 201 },
  );
}
