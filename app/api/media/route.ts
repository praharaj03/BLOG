import { NextResponse } from "next/server";
import { getAdminContext, getIdentity } from "@/lib/auth";
import { uploadToDrive } from "@/lib/drive";
import { IMAGE_TYPES, MAX_UPLOAD_BYTES } from "@/lib/constants";
import { getMyWritingRequest, isWritingBanned } from "@/lib/writing";
import { connectDB } from "@/lib/data/mongodb/db";
import { MediaUpload } from "@/lib/data/mongodb/models/MediaUpload";
import { matchesImageType } from "@/lib/image-validation";

type DriveErrorDetails = {
  httpStatus?: number;
  code?: string;
  reasons: string[];
  message: string;
};

function getDriveErrorDetails(error: unknown): DriveErrorDetails {
  const empty: DriveErrorDetails = { reasons: [], message: "" };
  if (!error || typeof error !== "object") return empty;

  const value = error as {
    code?: unknown;
    message?: unknown;
    status?: unknown;
    response?: { status?: unknown; data?: unknown };
    errors?: unknown;
  };
  const responseData =
    value.response?.data && typeof value.response.data === "object"
      ? (value.response.data as { error?: unknown })
      : undefined;
  const apiError =
    responseData?.error && typeof responseData.error === "object"
      ? (responseData.error as { errors?: unknown; message?: unknown; status?: unknown })
      : undefined;
  const errorItems = Array.isArray(apiError?.errors)
    ? apiError.errors
    : Array.isArray(value.errors)
      ? value.errors
      : [];
  const reasons = errorItems.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const reason = (item as { reason?: unknown }).reason;
    return typeof reason === "string" ? [reason] : [];
  });
  if (typeof apiError?.status === "string") reasons.push(apiError.status);
  if (typeof value.code === "string") reasons.push(value.code);

  const status = value.response?.status ?? value.status;
  return {
    httpStatus: typeof status === "number" ? status : undefined,
    code: typeof value.code === "string" ? value.code : undefined,
    reasons,
    message:
      typeof apiError?.message === "string"
        ? apiError.message
        : typeof value.message === "string"
          ? value.message
          : "",
  };
}

function getUploadError(error: unknown): { message: string; status: number; reason?: string; code?: string } {
  if (error instanceof Error && error.message.startsWith("Google Drive configuration")) {
    return { message: error.message, status: 500 };
  }

  const details = getDriveErrorDetails(error);
  const reason = details.reasons[0];
  const combinedReasons = details.reasons.join(" ").toLowerCase();
  const message = details.message.toLowerCase();

  if (combinedReasons.includes("storagequotaexceeded") || message.includes("storage quota")) {
    return {
      message: "Google service accounts have no My Drive storage quota. Set GOOGLE_DRIVE_FOLDER_ID to a folder in a Shared Drive where the service account has Content manager access.",
      status: 502,
      reason,
      code: details.code,
    };
  }
  if (
    combinedReasons.includes("accessnotconfigured") ||
    combinedReasons.includes("service_disabled") ||
    message.includes("drive api has not been used") ||
    message.includes("drive api is disabled")
  ) {
    return {
      message: "The Google Drive API is disabled for this service account's Google Cloud project. Enable the Drive API and try again.",
      status: 502,
      reason,
      code: details.code,
    };
  }
  if (details.httpStatus === 401 || details.httpStatus === 403 || combinedReasons.includes("insufficientfilepermissions")) {
    return {
      message: "Google Drive denied the upload. Verify the service-account credentials and grant the service account Editor access to the destination folder, or Content manager access to its Shared Drive.",
      status: 502,
      reason,
      code: details.code,
    };
  }
  if (details.httpStatus === 404 || combinedReasons.includes("notfound")) {
    return {
      message: "Google Drive could not find the destination folder. Check GOOGLE_DRIVE_FOLDER_ID.",
      status: 502,
      reason,
      code: details.code,
    };
  }

  return {
    message: "Google Drive upload failed. Verify the service-account credentials, Drive API, and destination folder permissions.",
    status: 502,
    reason,
    code: details.code,
  };
}

// Admin-only: uploads a cover image to Google Drive. Only the Drive file id is stored in Mongo.
export async function POST(req: Request) {
  const admin = await getAdminContext();
  const identity = await getIdentity();
  if (!admin) {
    if (!identity || (await isWritingBanned(identity.userId))) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const request = await getMyWritingRequest(identity.userId);
    if (!request || request.status !== "writing") {
      return NextResponse.json({ error: "Approved writing access is required." }, { status: 403 });
    }
  }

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
  if (!matchesImageType(buffer, file.type)) return NextResponse.json({ error: "The file does not match its image type." }, { status: 415 });
  const safeName = file.name.replace(/[^\w.-]/g, "_").slice(0, 120) || "cover";
  let fileId: string;
  try {
    fileId = await uploadToDrive(buffer, safeName, file.type);
    await connectDB();
    await MediaUpload.create({ fileId, userId: admin?.userId ?? identity!.userId });
  } catch (error) {
    const failure = getUploadError(error);
    console.error("Google Drive cover upload failed", {
      status: failure.status,
      reason: failure.reason,
      code: failure.code,
    });
    return NextResponse.json({ error: failure.message }, { status: failure.status });
  }

  return NextResponse.json({ fileId, url: `/api/media/${fileId}` }, { status: 201 });
}
