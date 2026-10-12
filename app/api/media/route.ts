import { NextResponse } from "next/server";
import { getAdminContext } from "@/lib/auth";
import { uploadToDrive } from "@/lib/drive";
import { IMAGE_TYPES, MAX_UPLOAD_BYTES } from "@/lib/constants";

function getUploadError(error: unknown): { message: string; status: number } {
  if (error instanceof Error && error.message.startsWith("Google Drive configuration")) {
    return { message: error.message, status: 500 };
  }

  if (error && typeof error === "object") {
    const details = error as {
      code?: unknown;
      response?: { data?: { error?: { errors?: Array<{ reason?: unknown }> } } };
    };
    const reason = details.response?.data?.error?.errors?.[0]?.reason;
    if (reason === "storageQuotaExceeded") {
      return {
        message: "Google service accounts have no My Drive storage quota. Set GOOGLE_DRIVE_FOLDER_ID to a folder in a Shared Drive where the service account has Content manager access.",
        status: 502,
      };
    }
    if (details.code === 403 || reason === "insufficientFilePermissions") {
      return {
        message: "Google Drive denied the upload. Enable the Drive API and grant the service account Editor access to the destination folder, or Content manager access to its Shared Drive.",
        status: 502,
      };
    }
    if (details.code === 404) {
      return {
        message: "Google Drive could not find the destination folder. Check GOOGLE_DRIVE_FOLDER_ID.",
        status: 502,
      };
    }
  }

  return {
    message: "Google Drive upload failed. Verify the service-account credentials, Drive API, and destination folder permissions.",
    status: 502,
  };
}

// Admin-only: uploads a cover image to Google Drive. Only the Drive file id is stored in Mongo.
export async function POST(req: Request) {
  const admin = await getAdminContext();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }
  if (!(IMAGE_TYPES as readonly string[]).includes(file.type)) {
    return NextResponse.json({ error: "Only JPEG, PNG, WEBP or GIF images" }, { status: 415 });
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json({ error: "Image must be 5 MB or smaller" }, { status: 413 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const safeName = file.name.replace(/[^\w.-]/g, "_").slice(0, 120) || "cover";
  let fileId: string;
  try {
    fileId = await uploadToDrive(buffer, safeName, file.type);
  } catch (error) {
    const failure = getUploadError(error);
    console.error("Google Drive cover upload failed", failure.status);
    return NextResponse.json({ error: failure.message }, { status: failure.status });
  }

  return NextResponse.json({ fileId, url: `/api/media/${fileId}` }, { status: 201 });
}
