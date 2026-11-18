import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";

export function AuthShell({ children }: { children: ReactNode }) {
  return <div className="mx-auto w-full max-w-md px-4 py-12 sm:py-20">
    <Link href="/" className="mb-6 inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-ocean-200">
      <ArrowLeft size={15} aria-hidden="true" /> Back to the blog
    </Link>
    <section className="card p-6 shadow-xl shadow-black/10 sm:p-8">
      <span aria-hidden="true" className="mb-6 grid h-10 w-10 place-items-center border border-stone-300 font-serif font-semibold text-ocean-300">AP</span>
      {children}
    </section>
    <p className="mt-5 text-center text-xs leading-6 text-slate-500">
      Read, share, and join the conversation. <Link href="/privacy" className="text-slate-400 underline underline-offset-4 hover:text-ocean-200">Privacy policy</Link>
    </p>
  </div>;
}
