import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Mail } from "lucide-react";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "About",
  description: `About ${site.name} and this personal blog covering ideas across many topics.`,
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 pb-24 pt-14 sm:px-6 sm:pt-20">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ocean-300">About</p>
      <h1 className="mt-4 text-4xl font-semibold leading-tight sm:text-5xl">A place for ideas worth sharing.</h1>
      <div className="md mt-7">
        <p>I’m {site.name}. This is my personal blog: a space for ideas, observations, practical lessons, and stories across whatever topics spark my curiosity.</p>
        <p>Some posts may explore technology and building things; others may take a different direction. The common thread is a desire to learn, think carefully, and share something useful.</p>
      </div>
      <div className="mt-9 flex flex-wrap gap-3">
        <a href={`mailto:${site.email}`} className="btn"><Mail size={16} /> Get in touch</a>
        <a href={site.portfolio} target="_blank" rel="noopener noreferrer" className="btn-ghost">Visit portfolio <ArrowUpRight size={15} /></a>
        <Link href="/#topics" className="btn-ghost">Explore the blog</Link>
      </div>
    </article>
  );
}
