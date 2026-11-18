import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireAdminPageContext } from "@/lib/admin-page-auth";
import { isObjectId } from "@/lib/utils";
import { getAdminWritingRequest } from "@/lib/writing";
import { PostEditor, type EditorInitial } from "@/components/admin/PostEditor";
import { Markdown } from "@/components/blog/Markdown";

export const metadata = { title: "Edit submission", robots: { index: false, follow: false } };

export default async function EditSubmissionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminPageContext();
  const { id } = await params;
  if (!isObjectId(id)) notFound();
  const request = await getAdminWritingRequest(id);
  if (!request || request.status !== "submitted" || !request.draft) notFound();

  const draft = request.draft;
  const initial: EditorInitial = {
    id: request.id,
    title: draft.title,
    authorName: draft.authorName,
    excerpt: draft.excerpt,
    content: draft.content,
    topic: draft.topic,
    tags: draft.tags,
    status: "draft",
    coverFileId: draft.coverFileId ?? null,
    coverUrl: draft.coverUrl ?? null,
    coverAlt: draft.coverAlt ?? "",
    links: draft.links,
  };

  return (
    <main className="mx-auto max-w-6xl px-4 pb-24 pt-10 sm:px-6">
      <Link href="/admin/requests" className="inline-flex items-center gap-2 text-sm text-slate-500 transition hover:text-ocean-300">
        <ArrowLeft size={15} /> Writing queue
      </Link>
      <p className="mt-8 text-xs uppercase tracking-widest text-ocean-300">Participant submission</p>
      <h1 className="mt-2 mb-8 text-3xl font-bold">Edit before publishing</h1>
      <PostEditor
        key={request.id}
        workflow="review"
        initial={initial}
        initialEditorContent={<Markdown>{draft.content}</Markdown>}
      />
    </main>
  );
}
