import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireAdminPageContext } from "@/lib/admin-page-auth";
import { getPostById } from "@/lib/queries";
import { isObjectId } from "@/lib/utils";
import { PostEditor } from "@/components/admin/PostEditor";
import { Markdown } from "@/components/blog/Markdown";
import { DeleteButton } from "@/components/admin/DeleteButton";

export const metadata = { title: "Edit post", robots: { index: false, follow: false } };

export default async function EditPostPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPageContext();

  const { id } = await params;
  if (!isObjectId(id)) notFound();

  const post = await getPostById(id);
  if (!post) notFound();

  return (
    <div className="mx-auto max-w-6xl px-4 pb-24 pt-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link href="/admin" className="inline-flex items-center gap-2 text-sm text-slate-500 transition hover:text-ocean-300">
          <ArrowLeft size={15} /> Dashboard
        </Link>
        <DeleteButton id={post.id} redirectTo="/admin" />
      </div>
      <p className="mt-8 text-xs uppercase tracking-widest text-ocean-300">Edit</p>
      <h1 className="mt-2 mb-8 text-3xl font-bold">{post.title}</h1>
      <PostEditor
        key={post.id}
        initialEditorContent={<Markdown>{post.content}</Markdown>}
        initial={{
          id: post.id,
          title: post.title,
          authorName: post.authorName,
          excerpt: post.excerpt,
          content: post.content,
          topic: post.topic,
          tags: post.tags,
          links: post.links ?? [],
          status: post.status,
          coverFileId: post.coverFileId,
          coverUrl: post.coverUrl,
          coverAlt: post.coverAlt,
        }}
      />
    </div>
  );
}
