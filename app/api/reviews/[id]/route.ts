import { NextResponse } from "next/server";
import { getAdminContext, getIdentity } from "@/lib/auth";
import { isObjectId } from "@/lib/utils";
import { refreshReviewStats } from "@/lib/engagement";
import { connectDB } from "@/lib/db";
import { Review } from "@/models/Review";

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const identity = await getIdentity();
  if (!identity) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  if (!isObjectId(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  await connectDB();
  const review = await Review.findById(id).select("userId postId");
  if (!review) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const isAdmin = (await getAdminContext()) !== null;
  if (review.userId !== identity.userId && !isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const postId = String(review.postId);
  await review.deleteOne();
  await refreshReviewStats(postId);

  return NextResponse.json({ ok: true });
}
