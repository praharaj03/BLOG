"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Loader2, Search, X } from "lucide-react";
import { SORT_OPTIONS, TOPICS } from "@/lib/constants";

// URL is the source of truth, so filters are shareable and survive refresh.
export function FilterBar() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const sort = params.get("sort") ?? "latest";
  const topic = params.get("topic") ?? "";
  const urlQ = params.get("q") ?? "";
  const [q, setQ] = useState(urlQ);
  const firstRun = useRef(true);

  function push(patch: Record<string, string | null>) {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    next.delete("page");
    startTransition(() => router.push(`${pathname}?${next.toString()}#topics`, { scroll: false }));
  }

  // Debounced search: only fires after the user pauses typing.
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    const t = setTimeout(() => {
      if (q.trim() !== urlQ) push({ q: q.trim() || null });
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  return (
    <div id="topics" className="scroll-mt-24 space-y-5">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="relative w-full md:max-w-sm">
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search posts, tags…"
            aria-label="Search posts"
            className="input pl-10 pr-10"
          />
          {isPending ? (
            <Loader2 size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 animate-spin text-ocean-400" />
          ) : q ? (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setQ("");
                push({ q: null });
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-slate-500 transition hover:text-ocean-300"
            >
              <X size={14} />
            </button>
          ) : null}
        </div>

        <div role="radiogroup" aria-label="Sort posts" className="flex w-full overflow-x-auto rounded-xl border border-white/10 bg-trench p-1 md:w-auto">
          {SORT_OPTIONS.map((s) => {
            const active = sort === s.key;
            return (
              <button
                key={s.key}
                role="radio"
                aria-checked={active}
                onClick={() => push({ sort: s.key === "latest" ? null : s.key })}
                className={`whitespace-nowrap rounded-lg px-3.5 py-2 text-sm transition duration-200 ${
                  active
                    ? "bg-ocean-400/15 text-ocean-200 shadow-inner shadow-ocean-400/10"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {s.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => push({ topic: null })}
          className={`chip ${
            !topic
              ? "border-ocean-400/50 bg-ocean-400/15 text-ocean-100"
              : "border-white/10 text-slate-400 hover:border-ocean-400/30 hover:text-ocean-200"
          }`}
        >
          All topics
        </button>
        {TOPICS.map((t) => (
          <button
            key={t}
            onClick={() => push({ topic: t })}
            className={`chip ${
              topic === t
                ? "border-ocean-400/50 bg-ocean-400/15 text-ocean-100"
                : "border-white/10 text-slate-400 hover:border-ocean-400/30 hover:text-ocean-200"
            }`}
          >
            {t}
          </button>
        ))}
      </div>
    </div>
  );
}
