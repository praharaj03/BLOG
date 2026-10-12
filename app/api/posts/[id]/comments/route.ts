import { NextResponse } from "next/server";
import { getIdentity } from "@/lib/auth";
import { isObjectId } from "@/lib/utils";
import { commentInput } from "@/lib/validators";
import { refreshCommentCount } from "@/lib/engagement";
import { getPostComments, serializeComment } from "@/lib/queries";
import { connectDB } from "@/lib/db";
import { Comment } from "@/models/Comment";
import { Post } from "@/models/Post";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const { id } = await params;
  if (!isObjectId(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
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

  await connectDB();
  if (!(await Post.exists({ _id: id, status: "published" }))) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const parentId = parsed.data.parentId ?? null;
  if (parentId) {
    // Replies may only target a comment on the same post (one level of threading).
    const parent = await Comment.findOne({ _id: parentId, postId: id }).select("parentId").lean<{
      parentId: unknown;
    }>();
    if (!parent) return NextResponse.json({ error: "Parent comment not found" }, { status: 400 });
    if (parent.parentId) {
      return NextResponse.json({ error: "Replies can only go one level deep" }, { status: 400 });
    }
  }

  const created = await Comment.create({
    postId: id,
    parentId,
    userId: identity.userId,
    authorName: identity.name,
    authorImage: identity.imageUrl,
    body: parsed.data.body,
  });
  await refreshCommentCount(id);

  return NextResponse.json(
    { comment: serializeComment(created.toObject()) },
    { status: 201 },
  );
}
