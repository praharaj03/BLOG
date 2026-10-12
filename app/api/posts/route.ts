import { NextResponse } from "next/server";
import { getAdminContext } from "@/lib/auth";
import { postInput } from "@/lib/validators";
import { createPost } from "@/lib/posts";
import { listPosts } from "@/lib/queries";
import { isSortKey, isTopic } from "@/lib/constants";

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const sort = isSortKey(sp.get("sort")) ? (sp.get("sort") as "latest") : "latest";
  const topic = isTopic(sp.get("topic")) ? (sp.get("topic") as never) : undefined;
  const q = (sp.get("q") ?? "").slice(0, 100) || undefined;
  const page = Math.max(1, Number(sp.get("page")) || 1);
  const limit = Math.min(Math.max(Number(sp.get("limit")) || 9, 1), 24);

  const data = await listPosts({ sort, topic, q, page, limit });
  return NextResponse.json(data, {
    headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120" },
  });
}

export async function POST(req: Request) {
  const admin = await getAdminContext();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json().catch(() => null);
  const parsed = postInput.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const post = await createPost(parsed.data);
  return NextResponse.json({ id: String(post._id), slug: post.slug }, { status: 201 });
}
