import { NextResponse } from "next/server";
import { getAdminContext } from "@/lib/auth";
import { postInput } from "@/lib/validators";
import { createPost } from "@/lib/posts";
import { listPosts } from "@/lib/queries";
import { isSortKey, isTopic } from "@/lib/constants";
import { boundedInteger } from "@/lib/utils";

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const sortValue = sp.get("sort");
  const topicValue = sp.get("topic");
  const sort = isSortKey(sortValue) ? sortValue : "latest";
  const topic = isTopic(topicValue) ? topicValue : undefined;
  const q = (sp.get("q") ?? "").slice(0, 100).trim() || undefined;
  const page = boundedInteger(sp.get("page"), 1, 1, 1_000_000);
  const limit = boundedInteger(sp.get("limit"), 9, 1, 24);
  const skip = sp.has("skip") ? boundedInteger(sp.get("skip"), 0, 0, 24_000_000) : undefined;

  const data = await listPosts({ sort, topic, q, page, limit, skip });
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
  return NextResponse.json(post, { status: 201 });
}
