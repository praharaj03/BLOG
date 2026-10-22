import { NextResponse } from "next/server";
import { getIdentity } from "@/lib/auth";
import { isObjectId } from "@/lib/utils";
import { toggleLike } from "@/lib/engagement";
import { data } from "@/lib/data";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const identity = await getIdentity();
  if (!identity) return NextResponse.json({ error: "Sign in to like posts" }, { status: 401 });

  const { id } = await params;
  if (!isObjectId(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  const exists = await data.isPublishedPost(id);
  if (!exists) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const result = await toggleLike(id, identity.userId);
  return NextResponse.json(result);
}
