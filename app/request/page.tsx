import Link from "next/link";
import { getAdminContext, getIdentity } from "@/lib/auth";
import { getMyWritingRequest, isWritingBanned } from "@/lib/writing";
import { RequestPanel } from "@/components/writing/RequestPanel";

export const metadata = { title: "Request to write", robots: { index: false, follow: false } };

export default async function RequestPage() {
  const admin = await getAdminContext();
  if (admin) {
    return (
      <main className="mx-auto max-w-3xl px-4 pb-24 pt-12 sm:px-6 sm:pt-16">
        <p className="text-xs uppercase tracking-widest text-ocean-300">Admin writing</p>
        <h1 className="mt-3 text-3xl font-bold sm:text-4xl">Write a post directly</h1>
        <p className="mt-4 max-w-xl text-sm leading-7 text-slate-400">
          Admin posts can be saved as drafts or published directly. Participant approval is not required.
        </p>
        <Link href="/admin/posts/new" className="btn mt-6">Open post editor</Link>
      </main>
    );
  }

  const identity = await getIdentity();
  if (!identity) {
    return (
      <main className="mx-auto max-w-3xl px-4 pb-24 pt-12 sm:px-6 sm:pt-16">
        <p className="text-xs uppercase tracking-widest text-ocean-300">Community writing</p>
        <h1 className="mt-3 text-3xl font-bold sm:text-4xl">Request to write a blog</h1>
        <p className="mt-4 max-w-xl text-sm leading-7 text-slate-400">
          Sign in to ask the admin for permission to contribute a post.
        </p>
        <Link href="/sign-in?redirect_url=%2Frequest" className="btn mt-6">Sign in to continue</Link>
      </main>
    );
  }

  const [request, banned] = await Promise.all([
    getMyWritingRequest(identity.userId),
    isWritingBanned(identity.userId),
  ]);

  return (
    <main className="mx-auto max-w-3xl px-4 pb-24 pt-12 sm:px-6 sm:pt-16">
      <p className="text-xs uppercase tracking-widest text-ocean-300">Community writing</p>
      <h1 className="mt-3 text-3xl font-bold sm:text-4xl">Request to write a blog</h1>
      <p className="mt-4 max-w-xl text-sm leading-7 text-slate-400">
        Get approval to write a post. Every submitted post is reviewed by the admin before it is published.
      </p>
      <RequestPanel name={identity.name} email={identity.email} request={request} banned={banned} />
    </main>
  );
}
