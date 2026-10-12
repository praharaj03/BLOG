"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Link2, Loader2, X } from "lucide-react";
import { IMAGE_TYPES, MAX_UPLOAD_BYTES, TOPICS, type Topic } from "@/lib/constants";
import { Markdown } from "@/components/blog/Markdown";

export type EditorInitial = {
  id?: string;
  title: string;
  excerpt: string;
  content: string;
  topic: Topic;
  tags: string[];
  status: "draft" | "published";
  coverFileId: string | null;
  coverUrl: string | null;
  coverAlt: string;
};

const EMPTY: EditorInitial = {
  title: "",
  excerpt: "",
  content: "",
  topic: TOPICS[0],
  tags: [],
  status: "draft",
  coverFileId: null,
  coverUrl: null,
  coverAlt: "",
};

export function PostEditor({ initial }: { initial?: EditorInitial }) {
  const router = useRouter();
  const [form, setForm] = useState<EditorInitial>(initial ?? EMPTY);
  const [tagText, setTagText] = useState((initial?.tags ?? []).join(", "));
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [coverSource, setCoverSource] = useState<"link" | "device">(
    initial?.coverUrl ? "link" : "device",
  );
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = <K extends keyof EditorInitial>(key: K, value: EditorInitial[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  async function uploadCover(file: File) {
    setError(null);
    if (!(IMAGE_TYPES as readonly string[]).includes(file.type)) {
      setError("Use a JPEG, PNG, WEBP or GIF image.");
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setError("Image must be 5 MB or smaller.");
      return;
    }
    setUploading(true);
    const body = new FormData();
    body.append("file", file);
    try {
      const res = await fetch("/api/media", { method: "POST", body });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(typeof data?.error === "string" ? data.error : "Upload failed.");
        return;
      }
      if (typeof data?.fileId !== "string" || !data.fileId) {
        setError("Google Drive did not return a file id. Please try again.");
        return;
      }
      set("coverUrl", null);
      set("coverFileId", data.fileId);
    } catch {
      setError("Could not reach the upload service. Check your connection and try again.");
    } finally {
      setUploading(false);
    }
  }

  async function save(status: "draft" | "published") {
    if (form.coverUrl) {
      try {
        const url = new URL(form.coverUrl);
        if (url.protocol !== "http:" && url.protocol !== "https:") {
          setError("Image link must use HTTP or HTTPS.");
          return;
        }
      } catch {
        setError("Enter a valid image link.");
        return;
      }
    }
    setSaving(true);
    setError(null);
    const isEdit = Boolean(form.id);
    const payload = {
      title: form.title,
      excerpt: form.excerpt,
      content: form.content,
      topic: form.topic,
      tags: tagText.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean).slice(0, 10),
      status,
      coverFileId: form.coverFileId,
      coverUrl: form.coverUrl,
      coverAlt: form.coverAlt,
    };
    const res = await fetch(isEdit ? `/api/posts/${form.id}` : "/api/posts", {
      method: isEdit ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setSaving(false);

    if (!res.ok) {
      const data = await res.json().catch(() => null);
      const msg =
        typeof data?.error === "string"
          ? data.error
          : "Please check the fields: title (3+ chars) and content (20+ chars) are required.";
      setError(msg);
      return;
    }
    router.push("/admin");
    router.refresh();
  }

  const isPublished = form.status === "published";

  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        save(form.status);
      }}
    >
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-5">
          <input
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
            placeholder="Post title"
            maxLength={160}
            required
            className="input !py-3.5 text-lg font-semibold"
          />
          <textarea
            value={form.excerpt}
            onChange={(e) => set("excerpt", e.target.value)}
            placeholder="Short summary shown on cards and in search results"
            maxLength={320}
            rows={2}
            className="input resize-y"
          />

          <div className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/[0.06] px-3 py-2">
              <div role="tablist" className="flex gap-1">
                {(["write", "preview"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    role="tab"
                    aria-selected={tab === t}
                    onClick={() => setTab(t)}
                    className={`rounded-lg px-3 py-1.5 text-sm capitalize transition ${
                      tab === t ? "bg-ocean-400/15 text-ocean-200" : "text-slate-500 hover:text-slate-300"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <span className="text-xs text-slate-600">Markdown supported</span>
            </div>
            {tab === "write" ? (
              <textarea
                value={form.content}
                onChange={(e) => set("content", e.target.value)}
                placeholder={"# Start writing\n\nUse **Markdown**, `code`, lists and links."}
                rows={22}
                className="block w-full resize-y bg-transparent p-5 font-mono text-sm leading-7 text-slate-200 outline-none placeholder:text-slate-700"
              />
            ) : (
              <div className="min-h-[24rem] p-5">
                {form.content.trim() ? <Markdown>{form.content}</Markdown> : <p className="text-sm text-slate-600">Nothing to preview yet.</p>}
              </div>
            )}
          </div>
        </div>

        <aside className="space-y-5">
          <div className="card space-y-4 p-5">
            <label className="block">
              <span className="text-xs uppercase tracking-wider text-slate-500">Topic</span>
              <select
                value={form.topic}
                onChange={(e) => set("topic", e.target.value as Topic)}
                className="input mt-2"
              >
                {TOPICS.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs uppercase tracking-wider text-slate-500">Tags</span>
              <input
                value={tagText}
                onChange={(e) => setTagText(e.target.value)}
                placeholder="nextjs, mongodb, performance"
                className="input mt-2"
              />
              <span className="mt-1.5 block text-xs text-slate-600">Comma separated, up to 10</span>
            </label>

            <div>
              <span className="text-xs uppercase tracking-wider text-slate-500">Cover image</span>
              <div className="mt-2 flex gap-1 rounded-lg bg-white/[0.03] p-1">
                <button
                  type="button"
                  disabled={uploading}
                  aria-pressed={coverSource === "link"}
                  onClick={() => {
                    setCoverSource("link");
                    set("coverFileId", null);
                  }}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-md px-3 py-2 text-xs transition ${
                    coverSource === "link" ? "bg-ocean-400/15 text-ocean-200" : "text-slate-500 hover:text-slate-300"
                  }`}
                >
                  <Link2 size={14} /> Use image link
                </button>
                <button
                  type="button"
                  disabled={uploading}
                  aria-pressed={coverSource === "device"}
                  onClick={() => {
                    setCoverSource("device");
                    set("coverUrl", null);
                  }}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-md px-3 py-2 text-xs transition ${
                    coverSource === "device" ? "bg-ocean-400/15 text-ocean-200" : "text-slate-500 hover:text-slate-300"
                  }`}
                >
                  <ImagePlus size={14} /> Upload from device
                </button>
              </div>
              {coverSource === "link" ? (
                <input
                  type="url"
                  value={form.coverUrl ?? ""}
                  onChange={(e) => {
                    set("coverFileId", null);
                    set("coverUrl", e.target.value || null);
                  }}
                  placeholder="https://example.com/image.jpg"
                  aria-label="Cover image URL"
                  className="input mt-3"
                />
              ) : (
                <label className="mt-3 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-ocean-400/25 bg-ocean-400/[0.03] px-4 py-6 text-center text-sm text-slate-400 transition hover:border-ocean-400/50 hover:text-ocean-200">
                  {uploading ? <Loader2 size={20} className="animate-spin text-ocean-400" /> : <ImagePlus size={20} className="text-ocean-400" />}
                  {uploading ? "Uploading to Drive…" : "Choose image from device (max 5 MB)"}
                  <input
                    type="file"
                    accept={IMAGE_TYPES.join(",")}
                    disabled={uploading}
                    className="sr-only"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) uploadCover(f);
                      e.target.value = "";
                    }}
                  />
                </label>
              )}
              {form.coverUrl || form.coverFileId ? (
                <div className="relative mt-2 overflow-hidden rounded-xl border border-white/10">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={form.coverUrl || `/api/media/${form.coverFileId}`}
                    alt=""
                    className="aspect-[16/9] w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      set("coverFileId", null);
                      set("coverUrl", null);
                    }}
                    aria-label="Remove cover image"
                    className="absolute right-2 top-2 rounded-full bg-abyss/80 p-1.5 text-slate-200 transition hover:text-rose-300"
                  >
                    <X size={14} />
                  </button>
                </div>
              ) : null}
              {form.coverUrl || form.coverFileId ? (
                <input
                  value={form.coverAlt}
                  onChange={(e) => set("coverAlt", e.target.value)}
                  placeholder="Alt text for accessibility"
                  maxLength={200}
                  className="input mt-3"
                />
              ) : null}
            </div>
          </div>

          <div className="card space-y-3 p-5">
            <p className="text-xs uppercase tracking-wider text-slate-500">Status: {isPublished ? "Published" : "Draft"}</p>
            <button type="button" className="btn w-full" disabled={saving || uploading} onClick={() => save("published")}>
              {saving ? "Saving…" : isPublished ? "Save changes" : "Publish"}
            </button>
            <button type="button" className="btn-ghost w-full" disabled={saving || uploading} onClick={() => save("draft")}>
              Save as draft
            </button>
            {error ? <p role="alert" className="text-sm text-rose-400">{error}</p> : null}
          </div>
        </aside>
      </div>
    </form>
  );
}
