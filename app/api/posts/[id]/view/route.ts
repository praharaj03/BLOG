import { NextResponse } from "next/server";
import { isObjectId } from "@/lib/utils";
import { recordView } from "@/lib/engagement";
import { data } from "@/lib/data";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isObjectId(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  const exists = await data.isPublishedPost(id);
  if (!exists) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await recordView(id);
  return NextResponse.json({ ok: true }, { status: 202 });
}
