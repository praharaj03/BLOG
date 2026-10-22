import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

const highlights = ["Technology", "Design", "Science", "Business", "Travel"];

export function TopicHighlights() {
  return (
    <nav aria-label="Explore topics" className="mb-10">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">Explore topics</h2>
        <Link href="/#topics" className="inline-flex items-center gap-1 text-xs text-ocean-300 transition hover:text-ocean-200">All topics <ArrowUpRight size={13} /></Link>
      </div>
      <ul className="flex flex-wrap gap-2">
        {highlights.map((topic) => (
          <li key={topic}>
            <Link href={`/?topic=${encodeURIComponent(topic)}#topics`} className="inline-flex rounded-full border border-white/10 bg-white/[0.025] px-4 py-2 text-sm text-slate-300 transition hover:border-ocean-400/40 hover:bg-ocean-400/[0.06] hover:text-ocean-200">{topic}</Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
