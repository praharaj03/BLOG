import { NextResponse } from "next/server";
import { streamDriveFile } from "@/lib/drive";
import { getAdminContext, getIdentity } from "@/lib/auth";
import { connectDB } from "@/lib/data/mongodb/db";
import { Post } from "@/lib/data/mongodb/models/Post";
import { WritingRequest } from "@/lib/data/mongodb/models/WritingRequest";
import { MediaUpload } from "@/lib/data/mongodb/models/MediaUpload";
import { IMAGE_TYPES } from "@/lib/constants";

// Public read proxy for cover images. Long-lived cache because file ids never change.
export async function GET(_req: Request, { params }: { params: Promise<{ fileId: string }> }) {
  const { fileId } = await params;
  if (!/^[\w-]{10,200}$/.test(fileId)) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }

  try {
    await connectDB();
    const published = await Post.exists({ status: "published", "coverImage.fileId": fileId });
    if (!published) {
      const [admin, identity] = await Promise.all([getAdminContext(), getIdentity()]);
      const owned = identity && (await MediaUpload.exists({ fileId, userId: identity.userId }) ||
        await WritingRequest.exists({ userId: identity.userId, $or: [{ "draft.coverFileId": fileId }, { "drafts.post.coverFileId": fileId }] }));
      if (!admin && !owned) return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    const { body, contentType } = await streamDriveFile(fileId);
    if (!(IMAGE_TYPES as readonly string[]).includes(contentType.split(";")[0].trim().toLowerCase())) {
      await body.cancel();
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return new Response(body, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": published ? "public, max-age=60, s-maxage=60" : "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}
