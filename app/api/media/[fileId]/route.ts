import { NextResponse } from "next/server";
import { streamDriveFile } from "@/lib/drive";

// Public read proxy for cover images. Long-lived cache because file ids never change.
export async function GET(_req: Request, { params }: { params: Promise<{ fileId: string }> }) {
  const { fileId } = await params;
  if (!/^[\w-]{10,}$/.test(fileId)) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }

  try {
    const { body, contentType } = await streamDriveFile(fileId);
    return new Response(body, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}
