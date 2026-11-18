"use client";

import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import {
  ExternalLink,
  Bold,
  Clock,
  Eye,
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
import { PostCover } from "@/components/blog/PostCover";
import { readingTime } from "@/lib/utils";
import { site } from "@/lib/site";
import { sanitizeEditorHtml } from "@/lib/editor-html";

export type EditorInitial = {
  id?: string;
  revision?: number;
  title: string;
  authorName: string;
  excerpt: string;
  content: string;
  topic: Topic;
  tags: string[];
  status: "draft" | "published";
  coverFileId: string | null;
  coverUrl: string | null;
  coverAlt: string;
  links: { label: string; url: string }[];
  participantComment?: string;
};

const EMPTY: EditorInitial = {
  title: "",
  authorName: site.name,
  excerpt: "",
  content: "",
  topic: TOPICS[0],
  tags: [],
  status: "draft",
  coverFileId: null,
  coverUrl: null,
  coverAlt: "",
  links: [],
  participantComment: "",
};

export function PostEditor({
  initial,
  initialEditorContent,
  workflow = "admin",
}: {
  initial?: EditorInitial;
  initialEditorContent?: ReactNode;
  workflow?: "admin" | "participant" | "review";
}) {
  const router = useRouter();
  const contentRef = useRef<HTMLDivElement>(null);
  const initialContentRef = useRef<HTMLDivElement>(null);
  const selectionRef = useRef<Range | null>(null);
  const previewTriggerRef = useRef<HTMLButtonElement>(null);
  const previewCloseRef = useRef<HTMLButtonElement>(null);
  const previewDialogRef = useRef<HTMLElement>(null);
  const [form, setForm] = useState<EditorInitial>(initial ?? EMPTY);
  const [tagText, setTagText] = useState((initial?.tags ?? []).join(", "));
  const [previewOpen, setPreviewOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [coverSource, setCoverSource] = useState<"link" | "device">(
    initial?.coverUrl ? "link" : "device",
  );
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [autoSaving, setAutoSaving] = useState(false);
  const changeVersion = useRef(0);
  const draftRevision = useRef(initial?.revision ?? 0);
  const saveQueue = useRef<Promise<unknown>>(Promise.resolve());
  const manualSavePending = useRef(false);
  const recoveryChecked = useRef(false);

  function enqueueSave<T>(action: () => Promise<T>): Promise<T> {
    const next = saveQueue.current.catch(() => undefined).then(action);
    saveQueue.current = next;
    return next;
  }

  function draftPayload() {
    return {
      ...form,
      content: contentRef.current?.innerHTML ?? form.content,
      tags: tagText.split(",").map((tag) => tag.trim().toLowerCase()).filter(Boolean),
      status: "draft" as const,
    };
  }

  function backupDraft() {
    if (workflow !== "participant" || !form.id) return;
    try { localStorage.setItem(`writing-draft:${form.id}`, JSON.stringify({ form: draftPayload(), tagText, revision: draftRevision.current })); }
    catch { /* Database saving still works when local storage is unavailable. */ }
  }

  useEffect(() => {
    setMounted(true);
    const source = initialContentRef.current?.firstElementChild;
    if (contentRef.current && source) {
      contentRef.current.innerHTML = sanitizeEditorHtml(source.classList.contains("md") ? source.innerHTML : source.outerHTML);
    } else if (contentRef.current && initial?.content) {
      contentRef.current.innerHTML = sanitizeEditorHtml(initial.content);
    }
  }, []);

  useEffect(() => {
    if (recoveryChecked.current || workflow !== "participant" || !initial?.id) return;
    recoveryChecked.current = true;
    try {
      const raw = localStorage.getItem(`writing-draft:${initial.id}`);
      if (!raw) return;
      const backup = JSON.parse(raw);
      if (backup.form?.id !== initial.id || typeof backup.form?.content !== "string" || typeof backup.tagText !== "string") return;
      if (backup.revision !== (initial.revision ?? 0) && !window.confirm("An unsaved local copy of this draft exists, and the server copy has changed. Restore the local copy for review?")) return;
      const recovered = { ...initial, ...backup.form, id: initial.id, authorName: initial.authorName, revision: initial.revision };
      recovered.content = sanitizeEditorHtml(recovered.content);
      setForm(recovered); setTagText(backup.tagText);
      if (contentRef.current) contentRef.current.innerHTML = recovered.content;
      changeVersion.current += 1; setDirty(true);
      setSuccess("Recovered your unsaved draft from this browser.");
    } catch { /* Ignore unavailable storage or invalid local copies. */ }
    // Recover once per editor mount, before saving or accepting user edits.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!previewOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    previewCloseRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setPreviewOpen(false);
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = Array.from(
        previewDialogRef.current?.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ) ?? [],
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      previewTriggerRef.current?.focus();
    };
  }, [previewOpen]);

  const set = <K extends keyof EditorInitial>(key: K, value: EditorInitial[K]) => {
    changeVersion.current += 1;
    setDirty(true);
    setForm((f) => ({ ...f, [key]: value }));
  };

  useEffect(() => {
    if (!dirty) return;
    backupDraft();
    const saveOnExit = () => {
      if (workflow !== "participant" || !form.id || manualSavePending.current) return;
      backupDraft();
      const body = JSON.stringify({ action: "save", post: draftPayload(), draftId: form.id,
        revision: draftRevision.current, participantComment: form.participantComment });
      // Browsers cap keepalive/beacon requests at roughly 64 KB. Larger drafts have a local recovery copy.
      const blob = new Blob([body], { type: "application/json" });
      if (blob.size <= 60_000) {
        const queued = typeof navigator.sendBeacon === "function" && navigator.sendBeacon("/api/writing/request", blob);
        if (!queued) void fetch("/api/writing/request", { method: "POST", body: blob, keepalive: true }).catch(() => {});
      }
    };
    const warnBeforeLeave = (event: BeforeUnloadEvent) => {
      saveOnExit();
      event.preventDefault(); event.returnValue = "";
    };
    const visibilityChanged = () => { if (document.visibilityState === "hidden") saveOnExit(); };
    window.addEventListener("beforeunload", warnBeforeLeave);
    window.addEventListener("pagehide", saveOnExit);
    document.addEventListener("visibilitychange", visibilityChanged);
    return () => {
      window.removeEventListener("beforeunload", warnBeforeLeave);
      window.removeEventListener("pagehide", saveOnExit);
      document.removeEventListener("visibilitychange", visibilityChanged);
    };
    // Snapshot the current form whenever it changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dirty, workflow, form, tagText]);

  useEffect(() => {
    if (!dirty || saving || workflow !== "participant" || !form.id) return;
    const version = changeVersion.current;
    const timer = window.setTimeout(() => {
      const post = draftPayload();
      setAutoSaving(true);
      void enqueueSave(async () => {
        if (manualSavePending.current) return;
        const response = await fetch("/api/writing/request", {
          method: "PATCH", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "save", draftId: form.id, revision: draftRevision.current,
            participantComment: form.participantComment, post }),
        });
        const data = await response.json().catch(() => null);
        if (!response.ok) throw new Error(getSaveErrorMessage(data?.error));
        draftRevision.current = data.draftRevision;
        if (changeVersion.current === version) {
          setDirty(false); setError(null); setSuccess("Draft autosaved.");
          try { localStorage.removeItem(`writing-draft:${form.id}`); } catch {}
        }
      }).catch((cause) => setError(cause instanceof Error ? cause.message : "Automatic draft save failed. Save your draft manually."))
        .finally(() => setAutoSaving(false));
    }, 1200);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dirty, saving, workflow, form, tagText]);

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
    for (const field of ["title", "authorName", "content", "excerpt", "topic", "tags", "links", "coverUrl", "coverFileId", "coverAlt"]) {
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
    setSuccess(null);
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
        const errorMsg = typeof data?.error === "string" ? data.error : "Upload failed.";
        setError(errorMsg);
        console.error("Upload error:", { status: res.status, error: errorMsg, data });
        return;
      }
      if (typeof data?.fileId !== "string" || !data.fileId) {
        setError("Google Drive did not return a file id. Please try again.");
        console.error("Invalid response:", data);
        return;
      }
      set("coverUrl", null);
      set("coverFileId", data.fileId);
      setSuccess("Image uploaded successfully to Google Drive!");
    } catch (err) {
      const errorMsg = "Could not reach the upload service. Check your connection and try again.";
      setError(errorMsg);
      console.error("Upload exception:", err);
    } finally {
      setUploading(false);
    }
  }

  async function save(status: "draft" | "published") {
    if (manualSavePending.current) return;
    const partialDraft = workflow === "participant" && status === "draft";
    const title = form.title.trim();
    const content = contentRef.current?.innerHTML ?? form.content;
    const contentText = contentRef.current?.innerText ?? content.replace(/<[^>]*>/g, " ");
    const tags = tagText.split(",").map((tag) => tag.trim().toLowerCase()).filter(Boolean);
    const links = partialDraft ? form.links : form.links.filter((link) => link.label.trim() || link.url.trim());
    if (!partialDraft && title.length < 3) {
      setError("Add a post title with at least 3 characters.");
      return;
    }
    if (!partialDraft && contentText.trim().length < 20) {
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
    if (!partialDraft && links.some((link) => !link.label.trim() || !/^https?:\/\//i.test(link.url.trim()))) {
      setError("Each link needs a label and a valid HTTP or HTTPS URL.");
      return;
    }
    if (!partialDraft && form.coverUrl) {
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
    manualSavePending.current = true;
    const version = changeVersion.current;
    backupDraft();
    setError(null);
    setSuccess(null);
    const isEdit = Boolean(form.id);
    const payload = {
      title,
      authorName: form.authorName,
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
    const participantAction = status === "published" ? "submit" : "save";
    const reviewAction = { action: "update-submission", requestId: form.id, post: payload };
    let res: Response;
    let data: { error?: unknown; id?: string; draftId?: string; draftRevision?: number } | null = null;
    try {
      res = await enqueueSave(async () => {
        const response = await fetch(
        workflow === "participant"
          ? "/api/writing/request"
          : workflow === "review"
            ? "/api/admin/writing"
            : isEdit
            ? `/api/posts/${form.id}`
            : "/api/posts",
        {
        method: workflow === "participant" || (isEdit && workflow !== "review") ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          workflow === "participant"
            ? { action: participantAction, post: payload, participantComment: form.participantComment, draftId: form.id, revision: draftRevision.current }
            : workflow === "review"
              ? reviewAction
              : payload,
        ),
      });
        data = await response.json().catch(() => null);
        if (response.ok && typeof data?.draftRevision === "number") draftRevision.current = data.draftRevision;
        return response;
      });
    } catch {
      setSaving(false);
      manualSavePending.current = false;
      setError("Could not reach the save service. Check your connection and try again.");
      return;
    }
    const result = data as { error?: unknown; id?: string; draftId?: string; draftRevision?: number } | null;
    setSaving(false);
    manualSavePending.current = false;

    if (!res.ok) {
      setError(getSaveErrorMessage(result?.error));
      return;
    }
    setDirty(changeVersion.current !== version);
    if (workflow === "participant" && form.id && changeVersion.current === version) {
      try { localStorage.removeItem(`writing-draft:${form.id}`); } catch {}
    }
    setForm((current) => ({ ...current, id: current.id ?? result?.draftId ?? result?.id, status }));
    if (workflow === "participant" && status === "published") router.push("/request");
    router.refresh();
    setSuccess(
      workflow === "participant"
        ? status === "published"
          ? "Publish request sent to the admin."
          : "Writing draft saved."
        : workflow === "review"
          ? "Submission changes saved. It remains in the publish queue."
          : status === "published"
            ? "Post published successfully."
            : "Draft saved successfully.",
    );
  }

  const isPublished = form.status === "published";

  return (
    <form
      className="space-y-6"
      aria-busy={saving || autoSaving}
      onSubmit={(e) => {
        e.preventDefault();
        save(form.status);
      }}
    >
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]" inert={saving}>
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
          <label className="block">
            <span className="sr-only">Author name</span>
            <input
              value={form.authorName}
              onChange={(e) => set("authorName", e.target.value)}
              placeholder="Author name"
              aria-label="Author name"
              maxLength={120}
              required={workflow !== "participant"}
              disabled={workflow === "participant"}
              className="input disabled:cursor-not-allowed disabled:opacity-60"
            />
            {workflow === "participant" && (
              <p className="mt-1.5 text-xs text-slate-500">
                Author name is set from your profile and cannot be changed.
              </p>
            )}
          </label>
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
              <span className="px-3 py-1.5 text-sm text-slate-300">Write</span>
              <button
                ref={previewTriggerRef}
                type="button"
                onClick={() => setPreviewOpen(true)}
                className="rounded-lg px-3 py-1.5 text-sm text-slate-400 transition hover:bg-ocean-400/10 hover:text-ocean-200"
              >
                Preview
              </button>
              <span className="text-xs text-slate-600">Rich text editor</span>
            </div>
            <div>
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
                onPaste={(event) => {
                  event.preventDefault();
                  const html = event.clipboardData.getData("text/html");
                  if (html) document.execCommand("insertHTML", false, sanitizeEditorHtml(html));
                  else document.execCommand("insertText", false, event.clipboardData.getData("text/plain"));
                  syncEditorContent();
                }}
                className="md min-h-[24rem] resize-y overflow-y-auto p-5 text-slate-200 outline-none"
              />
              <div ref={initialContentRef} hidden aria-hidden="true">{initialEditorContent}</div>
            </div>
          </div>
        </div>

        <aside className="space-y-5">
          {workflow === "participant" && (
            <div className="card space-y-3 p-5 border-ocean-400/30 bg-ocean-400/[0.03]">
              <label className="block">
                <span className="text-xs uppercase tracking-wider text-ocean-300">Message to admin</span>
                <textarea
                  value={form.participantComment ?? ""}
                  onChange={(e) => set("participantComment", e.target.value)}
                  placeholder="Optional: Let the admin know about your post..."
                  maxLength={1000}
                  rows={3}
                  className="input mt-2 resize-y"
                />
                <span className="mt-1.5 block text-xs text-slate-600">
                  {(form.participantComment?.length ?? 0)}/1000 characters
                </span>
              </label>
            </div>
          )}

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
                onChange={(e) => { changeVersion.current += 1; setDirty(true); setTagText(e.target.value); }}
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
            <p className="text-xs uppercase tracking-wider text-slate-500">
              {workflow === "participant"
                ? "Status: Writing draft"
                : workflow === "review"
                  ? "Status: Waiting for review"
                  : `Status: ${isPublished ? "Published" : "Draft"}`}
            </p>
            <p aria-live="polite" className={`text-xs ${dirty ? "text-amber-300" : "text-slate-600"}`}>
              {autoSaving ? "Saving draft…" : dirty ? "Unsaved changes" : "All changes saved"}
            </p>
            <button type="button" className="btn-ghost w-full" onClick={() => setPreviewOpen(true)}>
              Preview
            </button>
            <button type="button" className="btn w-full disabled:opacity-50" disabled={saving || uploading} onClick={() => save("published")}>
              {saving ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Saving…
                </>
              ) : workflow === "participant"
                ? "Raise publish request"
                : workflow === "review"
                  ? "Save review changes"
                  : isPublished
                    ? "Save changes"
                    : "Publish"}
            </button>
            <button type="button" className="btn-ghost w-full disabled:opacity-50" disabled={saving || uploading} onClick={() => save("draft")}>
              {saving ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Saving…
                </>
              ) : workflow === "participant"
                ? "Save writing draft"
                : workflow === "review"
                  ? "Save review changes"
                  : "Save as draft"}
            </button>
            {error ? <p role="alert" className="text-sm text-rose-400">{error}</p> : null}
            {success ? <p role="status" className="text-sm text-ocean-300">{success}</p> : null}
          </div>
        </aside>
      </div>
      {mounted && previewOpen ? createPortal(
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#080b09]/95 p-2 backdrop-blur-md sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setPreviewOpen(false);
          }}
        >
          <section
            ref={previewDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="post-preview-title"
            className="flex h-[96dvh] min-h-0 w-full max-w-[1200px] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0c110e] shadow-2xl shadow-black/60 motion-safe:animate-rise sm:h-[90dvh] sm:rounded-3xl"
          >
            <header className="z-10 flex shrink-0 items-center justify-between gap-4 border-b border-white/[0.08] bg-[#0c110e] px-4 py-3 sm:px-6">
              <div className="flex min-w-0 items-center gap-3">
                <Eye size={18} className="shrink-0 text-ocean-300" aria-hidden="true" />
                <div className="min-w-0">
                  <h2 id="post-preview-title" className="text-sm font-semibold text-slate-100">
                    Post Preview
                  </h2>
                  <p className="hidden text-xs text-slate-500 sm:block">
                    Preview how your post will appear to readers
                  </p>
                </div>
                <span className="hidden rounded-full border border-amber-400/20 bg-amber-400/[0.06] px-2.5 py-1 text-[11px] text-amber-300 sm:inline-flex">
                  Draft Preview
                </span>
              </div>
              <button
                ref={previewCloseRef}
                type="button"
                onClick={() => setPreviewOpen(false)}
                aria-label="Close preview"
                className="shrink-0 rounded-lg p-2 text-slate-400 transition hover:bg-white/[0.06] hover:text-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ocean-400"
              >
                <X size={20} aria-hidden="true" />
              </button>
            </header>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              <article className="mx-auto w-full max-w-5xl px-5 py-7 sm:px-10 sm:py-10 lg:px-14">
                <header>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="chip border-ocean-400/30 bg-ocean-400/10 text-ocean-200">{form.topic}</span>
                    {tagText.split(",").map((tag) => tag.trim()).filter(Boolean).map((tag, index) => (
                      <span
                        key={`${tag}-${index}`}
                        className="rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-xs text-slate-400"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                  <h1 className="mt-5 break-words text-3xl font-bold leading-tight text-slate-100 sm:text-4xl lg:text-5xl">
                    {form.title.trim() || "Untitled post"}
                  </h1>
                  {form.excerpt.trim() ? (
                    <p className="mt-4 text-lg leading-8 text-slate-400">{form.excerpt.trim()}</p>
                  ) : null}
                  <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-500">
                    <span>By <strong className="font-medium text-slate-300">{form.authorName.trim() || site.name}</strong></span>
                    <span className="text-amber-300">Draft preview</span>
                    <span className="inline-flex items-center gap-1.5"><Clock size={14} aria-hidden="true" />{readingTime(form.content)} min read</span>
                  </div>
                </header>
                {form.coverUrl || form.coverFileId ? (
                  <figure className="relative mt-8 aspect-[16/9] overflow-hidden rounded-2xl border border-white/[0.06] bg-trench">
                    <PostCover
                      src={form.coverUrl || `/api/media/${form.coverFileId}`}
                      alt={form.coverAlt || form.title}
                      sizes="(max-width: 1024px) 100vw, 1100px"
                      className="object-cover"
                    />
                  </figure>
                ) : null}
                {form.content.trim() ? (
                  <div className="md mt-8 min-w-0 break-words text-slate-200 [overflow-wrap:anywhere] [&_pre]:max-w-full [&_pre]:overflow-x-auto [&_img]:mx-auto [&_img]:h-auto [&_img]:max-w-full">
                    <Markdown>{form.content}</Markdown>
                  </div>
                ) : null}
                {form.links.some((link) => link.label.trim() && link.url.trim()) ? (
                  <section aria-labelledby="preview-links-title" className="mt-12 border-t border-white/[0.08] pt-8">
                    <h2 id="preview-links-title" className="text-xl font-semibold text-slate-100">Links &amp; resources</h2>
                    <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                      {form.links.filter((link) => link.label.trim() && link.url.trim()).map((link, index) => (
                        <li key={`${link.url}-${index}`} className="min-w-0">
                          <a
                            href={link.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="group flex min-h-14 items-center justify-between gap-4 rounded-xl border border-white/[0.08] bg-trench/70 px-4 py-3 text-sm text-slate-300 transition hover:border-ocean-400/40 hover:bg-ocean-400/[0.04] hover:text-ocean-200"
                          >
                            <span className="break-all">{link.label}</span>
                            <ExternalLink size={15} className="shrink-0 text-slate-500 transition group-hover:text-ocean-300" aria-hidden="true" />
                          </a>
                        </li>
                      ))}
                    </ul>
                  </section>
                ) : null}
              </article>
            </div>
          </section>
        </div>,
        document.body,
      ) : null}
    </form>
  );
}
