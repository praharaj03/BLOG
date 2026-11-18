import { NextResponse } from "next/server";
import { getIdentity } from "@/lib/auth";
import { isObjectId } from "@/lib/utils";
import { reviewInput } from "@/lib/validators";
import { getPostReviews, getReviewSummary } from "@/lib/queries";
import { data } from "@/lib/data";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const { id } = await params;
  if (!isObjectId(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  if (!(await data.isPublishedPost(id))) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const [reviews, summary] = await Promise.all([getPostReviews(id), getReviewSummary(id)]);
  return NextResponse.json({ reviews, summary });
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

  const saved = await data.upsertReview(id, {
    userId: identity.userId,
    name: identity.name,
    imageUrl: identity.imageUrl,
  }, parsed.data.rating, parsed.data.body);
  if (!saved) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const [reviews, summary] = await Promise.all([getPostReviews(id, 50, identity.userId), getReviewSummary(id)]);
  return NextResponse.json({ reviews, summary }, { status: 201 });
}
