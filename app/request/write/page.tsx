import { redirect } from "next/navigation";
import Link from "next/link";
import { getAdminContext, getIdentity } from "@/lib/auth";
import { getMyWritingRequest, isWritingBanned } from "@/lib/writing";
import { PostEditor, type EditorInitial } from "@/components/admin/PostEditor";
import { Markdown } from "@/components/blog/Markdown";

export const metadata = { title: "Write a post", robots: { index: false, follow: false } };

export default async function ParticipantWritePage({
  searchParams,
}: {
  searchParams: Promise<{ draftId?: string }>;
}) {
  if (await getAdminContext()) redirect("/admin/posts/new");
  const identity = await getIdentity();
  if (!identity) redirect("/sign-in?redirect_url=%2Frequest%2Fwrite");

  const [request, banned] = await Promise.all([
    getMyWritingRequest(identity.userId),
    isWritingBanned(identity.userId),
  ]);
  if (banned || !request || request.status !== "writing") redirect("/request");

  const { draftId } = await searchParams;
  const selectedDraft = draftId ? request.drafts.find((entry) => entry.id === draftId) : request.drafts[0];
  if (draftId && !selectedDraft) redirect("/request");
  if (!selectedDraft) redirect("/request");
  const draft = selectedDraft?.post;
  const initial: EditorInitial = {
    id: selectedDraft?.id,
    revision: selectedDraft.revision,
    title: draft?.title ?? "",
    authorName: identity.name,
    excerpt: draft?.excerpt ?? "",
    content: draft?.content ?? "",
    topic: draft?.topic ?? "Engineering",
    tags: draft?.tags ?? [],
    status: "draft",
    coverFileId: draft?.coverFileId ?? null,
    coverUrl: draft?.coverUrl ?? null,
    coverAlt: draft?.coverAlt ?? "",
    links: draft?.links ?? [],
    participantComment: request.participantComment ?? "",
  };

  return (
    <main className="mx-auto max-w-6xl px-4 pb-24 pt-10 sm:px-6">
      <Link href="/request" className="text-sm text-slate-400 transition hover:text-ocean-200">Manage drafts</Link>
      <p className="text-xs uppercase tracking-widest text-ocean-300">Approved contributor</p>
      <h1 className="mt-2 text-3xl font-bold">Write your post</h1>
      <p className="mt-3 mb-8 max-w-2xl text-sm leading-6 text-slate-400">
        Save a draft while you work, then raise a publish request when it’s ready. The post will remain private until the admin approves it.
      </p>
      <PostEditor
        key={selectedDraft.id}
        workflow="participant"
        initial={initial}
        initialEditorContent={draft?.content ? <Markdown>{draft.content}</Markdown> : undefined}
      />
    </main>
  );
}
