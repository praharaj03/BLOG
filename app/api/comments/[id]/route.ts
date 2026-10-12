import { NextResponse } from "next/server";
import { getAdminContext, getIdentity } from "@/lib/auth";
import { isObjectId } from "@/lib/utils";
import { refreshCommentCount } from "@/lib/engagement";
import { connectDB } from "@/lib/db";
import { Comment } from "@/models/Comment";

// Soft delete keeps reply threads intact. Owners and the admin may delete.
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const identity = await getIdentity();
  if (!identity) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  if (!isObjectId(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  await connectDB();
  const comment = await Comment.findById(id).select("userId postId isDeleted");
  if (!comment || comment.isDeleted) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const isAdmin = (await getAdminContext()) !== null;
  if (comment.userId !== identity.userId && !isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  comment.isDeleted = true;
  comment.body = "";
  await comment.save();
  await refreshCommentCount(String(comment.postId));

  return NextResponse.json({ ok: true });
}
