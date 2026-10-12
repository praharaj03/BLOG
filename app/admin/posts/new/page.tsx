import { notFound } from "next/navigation";
import { getAdminContext } from "@/lib/auth";
import { PostEditor } from "@/components/admin/PostEditor";

export const metadata = { title: "New post", robots: { index: false, follow: false } };

export default async function NewPostPage() {
  if (!(await getAdminContext())) notFound();
  return (
    <div className="mx-auto max-w-6xl px-4 pb-24 pt-10 sm:px-6">
      <p className="text-xs uppercase tracking-widest text-ocean-300">Write</p>
      <h1 className="mt-2 mb-8 text-3xl font-bold">New post</h1>
      <PostEditor />
    </div>
  );
}
