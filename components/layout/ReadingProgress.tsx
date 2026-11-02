"use client";

import { useEffect, useState } from "react";

export function ReadingProgress() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let frame = 0;
    const readingContent = document.querySelector<HTMLElement>("[data-reading-content]");
    if (!readingContent) return;

    const updateProgress = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const contentTop = readingContent.getBoundingClientRect().top + window.scrollY;
        const contentEnd = contentTop + readingContent.offsetHeight - window.innerHeight;
        const scrollableHeight = Math.max(0, contentEnd - contentTop);
        const nextProgress = scrollableHeight > 0
          ? Math.round(((window.scrollY - contentTop) / scrollableHeight) * 100)
          : window.scrollY >= contentTop ? 100 : 0;
        setProgress(Math.min(100, Math.max(0, nextProgress)));
      });
    };

    const resizeObserver = new ResizeObserver(updateProgress);
    resizeObserver.observe(readingContent);
    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);
    return () => {
      resizeObserver.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
    };
  }, []);

  const circumference = 2 * Math.PI * 17;
  return (
    <div
      role="progressbar"
      aria-label="Blog article reading progress"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={progress}
      aria-valuetext={`${progress}% of the article read`}
      className="fixed right-4 top-[4.75rem] z-40 grid h-11 w-11 place-items-center rounded-full border border-white/10 bg-abyss/90 shadow-lg shadow-black/20 backdrop-blur sm:hidden"
    >
      <svg viewBox="0 0 40 40" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="20" cy="20" r="17" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="2.5" />
        <circle
          cx="20"
          cy="20"
          r="17"
          fill="none"
          stroke="currentColor"
          className="text-ocean-300 transition-[stroke-dashoffset] duration-150"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - progress / 100)}
        />
      </svg>
      <span className="text-[10px] font-semibold tabular-nums text-slate-200">{progress}%</span>
    </div>
  );
}
