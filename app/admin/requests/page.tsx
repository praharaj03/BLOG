import { requireAdminPageContext } from "@/lib/admin-page-auth";
import { getAdminWritingQueues } from "@/lib/writing";
import { WritingQueues } from "@/components/admin/WritingQueues";

export const metadata = { title: "Writing requests", robots: { index: false, follow: false } };

export default async function WritingRequestsPage() {
  await requireAdminPageContext();
  const queues = await getAdminWritingQueues();
  return (
    <main className="mx-auto max-w-6xl px-4 pb-24 pt-10 sm:px-6 sm:pt-14">
      <p className="text-xs uppercase tracking-widest text-ocean-300">Admin</p>
      <h1 className="mt-2 mb-8 text-3xl font-bold sm:text-4xl">Writing requests</h1>
      <WritingQueues {...queues} />
    </main>
  );
}
