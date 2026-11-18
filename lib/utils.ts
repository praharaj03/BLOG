export function makeSlug(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);
}

export function readingTime(content: string): number {
  const text = content.replace(/<[^>]*>/g, " ").replace(/&nbsp;|&#160;/gi, " ");
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

/** Validate numbers before using them as database pagination arguments. */
export function boundedInteger(value: unknown, fallback: number, min: number, max: number): number {
  if (typeof value !== "string" && typeof value !== "number") return fallback;
  if (typeof value === "string" && !value.trim()) return fallback;
  const number = Number(value);
  return Number.isSafeInteger(number) ? Math.min(max, Math.max(min, number)) : fallback;
}

export function compact(n: number): string {
  return new Intl.NumberFormat("en", { notation: "compact" }).format(n);
}

export function isObjectId(v: string): boolean {
  return /^[a-f\d]{24}$/i.test(v);
}

/** UTC day key, e.g. "2026-10-12". Used for daily view buckets. */
export function dayKey(d: Date = new Date()): string {
  return d.toISOString().slice(0, 10);
}
