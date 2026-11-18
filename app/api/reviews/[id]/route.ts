import { NextResponse } from "next/server";
import { getAdminContext, getIdentity } from "@/lib/auth";
import { isObjectId } from "@/lib/utils";
import { data } from "@/lib/data";

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const identity = await getIdentity();
  if (!identity) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  if (!isObjectId(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  const review = await data.getReviewForDelete(id);
  if (!review) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const isAdmin = (await getAdminContext()) !== null;
  if (review.userId !== identity.userId && !isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await data.deleteReview(review.id, review.postId);

  return NextResponse.json({ ok: true, summary: await data.getReviewSummary(review.postId) });
}
