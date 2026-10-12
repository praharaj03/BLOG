import { NextResponse } from "next/server";
import { getIdentity } from "@/lib/auth";
import { isObjectId } from "@/lib/utils";
import { reviewInput } from "@/lib/validators";
import { refreshReviewStats } from "@/lib/engagement";
import { getPostReviews } from "@/lib/queries";
import { connectDB } from "@/lib/db";
import { Review } from "@/models/Review";
import { Post } from "@/models/Post";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const { id } = await params;
  if (!isObjectId(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  return NextResponse.json({ reviews: await getPostReviews(id) });
}

export async function POST(req: Request, { params }: Ctx) {
  const identity = await getIdentity();
  if (!identity) return NextResponse.json({ error: "Sign in to review" }, { status: 401 });

  const { id } = await params;
  if (!isObjectId(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  const parsed = reviewInput.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  await connectDB();
  if (!(await Post.exists({ _id: id, status: "published" }))) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  // One review per user: updating replaces the previous rating/text.
  await Review.updateOne(
    { postId: id, userId: identity.userId },
    {
      $set: {
        authorName: identity.name,
        authorImage: identity.imageUrl,
        rating: parsed.data.rating,
        body: parsed.data.body,
      },
      $setOnInsert: { postId: id, userId: identity.userId },
    },
    { upsert: true },
  );
  await refreshReviewStats(id);

  return NextResponse.json({ reviews: await getPostReviews(id) }, { status: 201 });
}
