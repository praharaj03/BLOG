"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, Loader2, Search, SlidersHorizontal, X } from "lucide-react";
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
  const [previousUrlQ, setPreviousUrlQ] = useState(urlQ);
  const [topicMenuOpen, setTopicMenuOpen] = useState(false);
  const topicPanel = useRef<HTMLDivElement>(null);
  const topicTrigger = useRef<HTMLButtonElement>(null);
  if (previousUrlQ !== urlQ) { setPreviousUrlQ(urlQ); setQ(urlQ); }

  const push = useCallback((patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params.toString());
    if (!("q" in patch)) {
      if (q.trim()) next.set("q", q.trim());
      else next.delete("q");
    }
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    next.delete("page");
    startTransition(() => router.push(`${pathname}?${next.toString()}#posts`, { scroll: false }));
  }, [params, pathname, q, router]);

  // Debounced search: only fires after the user pauses typing.
  useEffect(() => {
    if (q.trim() === urlQ) return;
    const t = setTimeout(() => {
      if (q.trim() !== urlQ) push({ q: q.trim() || null });
    }, 350);
    return () => clearTimeout(t);
  }, [q, urlQ, push]);

  useEffect(() => {
    if (!topicMenuOpen) return;
    topicPanel.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setTopicMenuOpen(false); topicTrigger.current?.focus(); }
    };
    const outside = (event: PointerEvent) => {
      if (!topicPanel.current?.contains(event.target as Node) && !topicTrigger.current?.contains(event.target as Node)) setTopicMenuOpen(false);
    };
    document.addEventListener("keydown", escape);
    document.addEventListener("pointerdown", outside);
    return () => { document.removeEventListener("keydown", escape); document.removeEventListener("pointerdown", outside); };
  }, [topicMenuOpen]);

  return (
    <div id="filters" className="scroll-mt-24 space-y-5">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="relative w-full md:max-w-sm">
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search posts, tags…"
            aria-label="Search posts"
            maxLength={100}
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

        <div role="radiogroup" aria-label="Sort posts" className="flex w-full items-center gap-1 overflow-x-auto md:w-auto">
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
                    ? "bg-ocean-400/10 text-ocean-300"
                    : "text-slate-400 hover:bg-white/[0.04] hover:text-slate-100"
                }`}
              >
                {s.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="relative flex flex-wrap items-center gap-3">
        <button
          ref={topicTrigger}
          type="button"
          aria-haspopup="dialog"
          aria-expanded={topicMenuOpen}
          aria-controls="topic-filter-panel"
          onClick={() => setTopicMenuOpen((open) => !open)}
          className="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-trench px-4 py-2 text-sm text-slate-200 transition hover:border-ocean-400/60 hover:text-ocean-200"
        >
          <SlidersHorizontal size={15} />
          <span>Topic: {topic || "All topics"}</span>
          <ChevronDown size={14} className={`text-slate-500 transition ${topicMenuOpen ? "rotate-180" : ""}`} />
        </button>
        {topic ? (
          <button onClick={() => push({ topic: null })} className="text-xs text-ocean-300 transition hover:text-ocean-200">
            Clear filter
          </button>
        ) : null}
        <div
          id="topic-filter-panel"
          ref={topicPanel}
          aria-hidden={!topicMenuOpen}
          inert={!topicMenuOpen}
          className={`topic-menu absolute left-0 top-full z-30 w-[min(22rem,calc(100vw-2rem))] ${topicMenuOpen ? "topic-menu--open" : ""}`}
        >
          <div role="dialog" aria-label="Choose a topic" className="topic-menu__panel rounded-2xl border border-white/10 bg-[#0c110e] shadow-2xl shadow-black/50">
            <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-3">
              <div>
                <p className="text-sm font-semibold text-slate-100">Filter by topic</p>
                <p className="mt-0.5 text-xs text-slate-500">Choose a topic to filter posts</p>
              </div>
              <button type="button" onClick={() => setTopicMenuOpen(false)} aria-label="Close topic filter" className="rounded-full p-2 text-slate-500 transition hover:bg-white/[0.06] hover:text-slate-200"><X size={16} /></button>
            </div>
            <div className="topic-menu__items max-h-72 overflow-y-auto p-2">
              <button
                type="button"
                aria-pressed={!topic}
                onClick={() => { push({ topic: null }); setTopicMenuOpen(false); }}
                className={`topic-menu__item ${!topic ? "topic-menu__item--active" : ""}`}
              >All topics</button>
              {TOPICS.map((item) => (
                <button
                  type="button"
                  key={item}
                  aria-pressed={topic === item}
                  onClick={() => { push({ topic: item }); setTopicMenuOpen(false); }}
                  className={`topic-menu__item ${topic === item ? "topic-menu__item--active" : ""}`}
                >{item}</button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
