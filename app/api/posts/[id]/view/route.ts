import { NextResponse } from "next/server";
import { isObjectId } from "@/lib/utils";
import { recordView } from "@/lib/engagement";
import { connectDB } from "@/lib/db";
import { Post } from "@/models/Post";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isObjectId(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  await connectDB();
  const exists = await Post.exists({ _id: id, status: "published" });
  if (!exists) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await recordView(id);
  return NextResponse.json({ ok: true }, { status: 202 });
}
