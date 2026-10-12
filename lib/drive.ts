import { Readable } from "node:stream";
import { google, type drive_v3 } from "googleapis";

// drive.file = least privilege: the app only touches files it created or that were shared with it.
const SCOPES = ["https://www.googleapis.com/auth/drive.file"];

function requiredEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value || /REPLACE|YOUR_|your-project/i.test(value)) {
    throw new Error(`Google Drive configuration is incomplete: set ${name} in .env`);
  }
  return value;
}

function driveClient(): drive_v3.Drive {
  const email = requiredEnv("GOOGLE_SERVICE_ACCOUNT_EMAIL");
  const key = requiredEnv("GOOGLE_PRIVATE_KEY").replace(/\\n/g, "\n");
  if (!key.includes("-----BEGIN PRIVATE KEY-----") || !key.includes("-----END PRIVATE KEY-----")) {
    throw new Error("Google Drive configuration is invalid: GOOGLE_PRIVATE_KEY must be a complete PEM private key");
  }

  const auth = new google.auth.JWT({ email, key, scopes: SCOPES });
  return google.drive({ version: "v3", auth });
}

export async function uploadToDrive(buffer: Buffer, name: string, mimeType: string): Promise<string> {
  const folderId = requiredEnv("GOOGLE_DRIVE_FOLDER_ID");

  const res = await driveClient().files.create({
    requestBody: { name, parents: [folderId] },
    media: { mimeType, body: Readable.from(buffer) },
    fields: "id",
    supportsAllDrives: true,
  });

  if (!res.data.id) throw new Error("Drive did not return a file id");
  return res.data.id;
}

/** Streams a Drive file through our server so the Drive file itself never needs to be public. */
export async function streamDriveFile(fileId: string) {
  const res = await driveClient().files.get(
    { fileId, alt: "media" },
    { responseType: "stream" },
  );
  const body = Readable.toWeb(res.data as unknown as Readable) as unknown as ReadableStream;
  return {
    body,
    contentType: String(res.headers["content-type"] ?? "application/octet-stream"),
  };
}
