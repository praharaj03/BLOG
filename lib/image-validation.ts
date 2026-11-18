export function matchesImageType(buffer: Uint8Array, mimeType: string): boolean {
  const signature = (...bytes: number[]) => bytes.every((value, index) => buffer[index] === value);
  const ascii = (start: number, end: number) => String.fromCharCode(...buffer.subarray(start, end));
  if (mimeType === "image/jpeg") return signature(0xff, 0xd8, 0xff);
  if (mimeType === "image/png") return signature(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);
  if (mimeType === "image/gif") return ["GIF87a", "GIF89a"].includes(ascii(0, 6));
  if (mimeType === "image/webp") return ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP";
  return false;
}
