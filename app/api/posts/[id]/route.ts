import { NextResponse } from "next/server";
import { getAdminContext } from "@/lib/auth";
import { isObjectId } from "@/lib/utils";
import { postPatch } from "@/lib/validators";
import { deletePost, updatePost } from "@/lib/posts";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  const admin = await getAdminContext();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  if (!isObjectId(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  const parsed = postPatch.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const post = await updatePost(id, parsed.data);
  if (!post) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true, slug: post.slug });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const admin = await getAdminContext();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  if (!isObjectId(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  const ok = await deletePost(id);
  if (!ok) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
