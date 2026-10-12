// Client-safe constants (no server imports here).

export const TOPICS = [
  "Engineering",
  "Web Development",
  "AI & ML",
  "Open Source",
  "Career",
  "Tutorials",
  "Personal",
] as const;

export type Topic = (typeof TOPICS)[number];

export const SORT_OPTIONS = [
  { key: "latest", label: "Latest" },
  { key: "popular", label: "Most viewed" },
  { key: "liked", label: "Most liked" },
  { key: "rated", label: "Top rated" },
] as const;

export type SortKey = (typeof SORT_OPTIONS)[number]["key"];

export const SORT_KEYS: readonly string[] = SORT_OPTIONS.map((s) => s.key);

export const isTopic = (v: unknown): v is Topic =>
  typeof v === "string" && (TOPICS as readonly string[]).includes(v);

export const isSortKey = (v: unknown): v is SortKey =>
  typeof v === "string" && SORT_KEYS.includes(v);

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;
