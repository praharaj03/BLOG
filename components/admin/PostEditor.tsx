"use client";

import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ExternalLink,
  Bold,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Loader2,
  Minus,
  Quote,
  Redo2,
  Strikethrough,
  Underline,
  Undo2,
  X,
} from "lucide-react";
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
  links: { label: string; url: string }[];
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
  links: [],
};

export function PostEditor({
  initial,
  initialEditorContent,
}: {
  initial?: EditorInitial;
  initialEditorContent?: ReactNode;
}) {
  const router = useRouter();
  const contentRef = useRef<HTMLDivElement>(null);
  const selectionRef = useRef<Range | null>(null);
  const [form, setForm] = useState<EditorInitial>(initial ?? EMPTY);
  const [tagText, setTagText] = useState((initial?.tags ?? []).join(", "));
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [coverSource, setCoverSource] = useState<"link" | "device">(
    initial?.coverUrl ? "link" : "device",
  );
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);

  const set = <K extends keyof EditorInitial>(key: K, value: EditorInitial[K]) => {
    setDirty(true);
    setForm((f) => ({ ...f, [key]: value }));
  };

  useEffect(() => {
    if (!dirty) return;
    const warnBeforeLeave = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnBeforeLeave);
    return () => window.removeEventListener("beforeunload", warnBeforeLeave);
  }, [dirty]);

  function syncEditorContent() {
    if (contentRef.current) set("content", contentRef.current.innerHTML);
  }

  function applyFormat(command: string, value?: string) {
    const editor = contentRef.current;
    editor?.focus();
    if (editor && selectionRef.current) {
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(selectionRef.current);
      selectionRef.current = null;
    }
    document.execCommand(command, false, value);
    syncEditorContent();
  }

  function rememberSelection() {
    const editor = contentRef.current;
    const selection = window.getSelection();
    if (editor && selection?.rangeCount && editor.contains(selection.anchorNode)) {
      selectionRef.current = selection.getRangeAt(0).cloneRange();
    }
  }

  function insertHorizontalRule() {
    applyFormat("insertHorizontalRule");
  }

  function insertLink() {
    const url = window.prompt("Enter the link URL");
    if (!url) return;
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        setError("Links must use HTTP or HTTPS.");
        return;
      }
    } catch {
      setError("Enter a valid link URL.");
      return;
    }
    setError(null);
    applyFormat("createLink", url);
  }

  function getSaveErrorMessage(error: unknown): string {
    if (typeof error === "string") return error;
    if (!error || typeof error !== "object") {
      return "Please check the post title and content, then try again.";
    }

    const value = error as {
      fieldErrors?: Record<string, unknown>;
      formErrors?: unknown;
    };
    for (const field of ["title", "content", "excerpt", "topic", "tags"]) {
      const messages = value.fieldErrors?.[field];
      if (Array.isArray(messages) && typeof messages[0] === "string") {
        return messages[0];
      }
    }
    if (Array.isArray(value.formErrors) && typeof value.formErrors[0] === "string") {
      return value.formErrors[0];
    }
    return "Please check the post title and content, then try again.";
  }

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

  async function save(status: "draft" | "published", preview = false) {
    const title = form.title.trim();
    const content = contentRef.current?.innerHTML ?? form.content;
    const contentText = contentRef.current?.innerText ?? content.replace(/<[^>]*>/g, " ");
    const tags = tagText.split(",").map((tag) => tag.trim().toLowerCase()).filter(Boolean);
    const links = form.links.filter((link) => link.label.trim() || link.url.trim());
    if (title.length < 3) {
      setError("Add a post title with at least 3 characters.");
      return;
    }
    if (contentText.trim().length < 20) {
      setError("Add at least 20 characters to your blog post.");
      return;
    }
    if (tags.length > 10) {
      setError("Use no more than 10 tags.");
      return;
    }
    if (tags.some((tag) => tag.length > 30)) {
      setError("Each tag must be 30 characters or fewer.");
      return;
    }
    if (links.length > 10) {
      setError("Add no more than 10 links.");
      return;
    }
    if (links.some((link) => !link.label.trim() || !/^https?:\/\//i.test(link.url.trim()))) {
      setError("Each link needs a label and a valid HTTP or HTTPS URL.");
      return;
    }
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
    setSuccess(null);
    const isEdit = Boolean(form.id);
    const payload = {
      title,
      excerpt: form.excerpt,
      content,
      topic: form.topic,
      tags,
      links: links.map((link) => ({ label: link.label.trim(), url: link.url.trim() })),
      status,
      coverFileId: form.coverFileId,
      coverUrl: form.coverUrl,
      coverAlt: form.coverAlt,
    };
    let res: Response;
    try {
      res = await fetch(isEdit ? `/api/posts/${form.id}` : "/api/posts", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    } catch {
      setSaving(false);
      setError("Could not reach the save service. Check your connection and try again.");
      return;
    }
    const data = await res.json().catch(() => null);
    setSaving(false);

    if (!res.ok) {
      setError(getSaveErrorMessage(data?.error));
      return;
    }
    setDirty(false);
    setForm((current) => ({ ...current, id: current.id ?? data?.id, status }));
    router.refresh();
    if (preview && typeof data?.slug === "string") {
      router.push(`/blog/${data.slug}`);
      return;
    }
    setSuccess(status === "published" ? "Post published successfully." : "Draft saved successfully.");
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
            aria-label="Post title"
            maxLength={160}
            required
            className="input !py-3.5 text-lg font-semibold"
          />
          <textarea
            value={form.excerpt}
            onChange={(e) => set("excerpt", e.target.value)}
            placeholder="Short summary shown on cards and in search results"
            aria-label="Post summary"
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
              <span className="text-xs text-slate-600">Rich text editor</span>
            </div>
            <div className={tab === "write" ? "" : "hidden"}>
              <div
                role="toolbar"
                aria-label="Text formatting"
                onMouseDown={rememberSelection}
                className="flex flex-wrap items-center gap-1 border-b border-white/[0.06] px-3 py-2"
              >
                {[
                  { label: "Bold", Icon: Bold, command: "bold" },
                  { label: "Italic", Icon: Italic, command: "italic" },
                  { label: "Underline", Icon: Underline, command: "underline" },
                  { label: "Strikethrough", Icon: Strikethrough, command: "strikeThrough" },
                  { label: "Bulleted list", Icon: List, command: "insertUnorderedList" },
                  { label: "Numbered list", Icon: ListOrdered, command: "insertOrderedList" },
                  { label: "Block quote", Icon: Quote, command: "formatBlock", value: "blockquote" },
                  { label: "Horizontal rule", Icon: Minus, action: insertHorizontalRule },
                ].map(({ label, Icon, command, value, action }) => (
                  <button
                    key={label}
                    type="button"
                    title={label}
                    aria-label={label}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={action ?? (() => applyFormat(command!, value))}
                    className="rounded-md p-2 text-slate-400 transition hover:bg-white/[0.06] hover:text-ocean-200"
                  >
                    <Icon size={16} aria-hidden="true" />
                  </button>
                ))}
                <label className="sr-only" htmlFor="editor-block-style">Text style</label>
                <select
                  id="editor-block-style"
                  aria-label="Text style"
                  defaultValue="p"
                  onChange={(event) => applyFormat("formatBlock", event.target.value)}
                  className="rounded-md border border-white/10 bg-trench px-2 py-1.5 text-xs text-slate-300"
                >
                  <option value="p">Paragraph</option>
                  <option value="h1">Heading 1</option>
                  <option value="h2">Heading 2</option>
                  <option value="h3">Heading 3</option>
                  <option value="pre">Code block</option>
                </select>
                <label className="sr-only" htmlFor="editor-font-family">Font</label>
                <select
                  id="editor-font-family"
                  aria-label="Font"
                  defaultValue="Arial"
                  onChange={(event) => applyFormat("fontName", event.target.value)}
                  className="rounded-md border border-white/10 bg-trench px-2 py-1.5 text-xs text-slate-300"
                >
                  <option value="Arial">Arial</option>
                  <option value="Georgia">Georgia</option>
                  <option value="Times New Roman">Times New Roman</option>
                  <option value="Verdana">Verdana</option>
                  <option value="Courier New">Courier New</option>
                  <option value="Trebuchet MS">Trebuchet MS</option>
                </select>
                <button
                  type="button"
                  title="Insert link"
                  aria-label="Insert link"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={insertLink}
                  className="rounded-md p-2 text-slate-400 transition hover:bg-white/[0.06] hover:text-ocean-200"
                >
                  <Link2 size={16} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  title="Undo"
                  aria-label="Undo"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => applyFormat("undo")}
                  className="rounded-md p-2 text-slate-400 transition hover:bg-white/[0.06] hover:text-ocean-200"
                >
                  <Undo2 size={16} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  title="Redo"
                  aria-label="Redo"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => applyFormat("redo")}
                  className="rounded-md p-2 text-slate-400 transition hover:bg-white/[0.06] hover:text-ocean-200"
                >
                  <Redo2 size={16} aria-hidden="true" />
                </button>
              </div>
              <div
                ref={contentRef}
                contentEditable
                suppressContentEditableWarning
                role="textbox"
                aria-label="Blog content"
                aria-multiline="true"
                data-placeholder="Start writing your blog..."
                onInput={syncEditorContent}
                className="md min-h-[24rem] resize-y overflow-y-auto p-5 text-slate-200 outline-none"
              >
                {initialEditorContent}
              </div>
            </div>
            {tab === "preview" ? (
              <div className="min-h-[24rem] p-5">
                {form.content.trim() ? <Markdown>{form.content}</Markdown> : <p className="text-sm text-slate-600">Nothing to preview yet.</p>}
              </div>
            ) : null}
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

            <div className="space-y-3 border-t border-white/[0.06] pt-4">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs uppercase tracking-wider text-slate-500">Links at end of post</span>
                <span className="text-xs text-slate-600">{form.links.length}/10</span>
              </div>
              {form.links.map((link, index) => (
                <div key={index} className="space-y-2 rounded-xl border border-white/[0.06] p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-500">Link {index + 1}</span>
                    <button
                      type="button"
                      aria-label={`Remove link ${index + 1}`}
                      onClick={() => set("links", form.links.filter((_, i) => i !== index))}
                      className="rounded p-1 text-slate-500 hover:text-rose-300"
                    ><X size={14} /></button>
                  </div>
                  <input
                    value={link.label}
                    onChange={(event) => set("links", form.links.map((item, i) => i === index ? { ...item, label: event.target.value } : item))}
                    placeholder="Link title"
                    maxLength={80}
                    aria-label={`Link ${index + 1} title`}
                    className="input"
                  />
                  <input
                    type="url"
                    value={link.url}
                    onChange={(event) => set("links", form.links.map((item, i) => i === index ? { ...item, url: event.target.value } : item))}
                    placeholder="https://example.com"
                    aria-label={`Link ${index + 1} URL`}
                    className="input"
                  />
                </div>
              ))}
              {form.links.length < 10 ? (
                <button
                  type="button"
                  onClick={() => set("links", [...form.links, { label: "", url: "" }])}
                  className="btn-ghost w-full"
                ><ExternalLink size={14} /> Add a link</button>
              ) : null}
            </div>

            <label className="block">
              <span className="text-xs uppercase tracking-wider text-slate-500">Tags</span>
              <input
                value={tagText}
                onChange={(e) => { setDirty(true); setTagText(e.target.value); }}
                placeholder="nextjs, mongodb, performance"
                className="input mt-2"
              />
              <span className="mt-1.5 block text-xs text-slate-600">
                Comma separated, up to 10 tags; 30 characters per tag
              </span>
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
            <p aria-live="polite" className={`text-xs ${dirty ? "text-amber-300" : "text-slate-600"}`}>{dirty ? "Unsaved changes" : "All changes saved"}</p>
            <button type="button" className="btn-ghost w-full" disabled={saving || uploading} onClick={() => save(form.status, true)}>
              Preview full post
            </button>
            <button type="button" className="btn w-full" disabled={saving || uploading} onClick={() => save("published")}>
              {saving ? "Saving…" : isPublished ? "Save changes" : "Publish"}
            </button>
            <button type="button" className="btn-ghost w-full" disabled={saving || uploading} onClick={() => save("draft")}>
              Save as draft
            </button>
            {error ? <p role="alert" className="text-sm text-rose-400">{error}</p> : null}
            {success ? <p role="status" className="text-sm text-ocean-300">{success}</p> : null}
          </div>
        </aside>
      </div>
    </form>
  );
}
