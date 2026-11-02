"use client";

import { useState, type ReactNode } from "react";
import { Minus, Plus, RotateCcw } from "lucide-react";

const MIN_ZOOM = 0.9;
const MAX_ZOOM = 1.3;
const STEP = 0.1;

export function ArticleZoom({ children }: { children: ReactNode }) {
  const [zoom, setZoom] = useState(1);
  const percent = Math.round(zoom * 100);

  return (
    <section className="article-readable mx-auto mt-12 w-full max-w-4xl sm:mt-16" style={{ "--article-zoom": zoom } as React.CSSProperties}>
      <div className="mb-5 flex items-center justify-end gap-1.5">
        <span className="mr-2 text-xs text-slate-500">Text size</span>
        <button
          type="button"
          aria-label="Zoom out article text"
          title="Zoom out"
          disabled={zoom <= MIN_ZOOM}
          onClick={() => setZoom((value) => Math.max(MIN_ZOOM, Math.round((value - STEP) * 10) / 10))}
          className="article-zoom-button"
        ><Minus size={15} /></button>
        <span aria-live="polite" className="min-w-12 text-center text-xs tabular-nums text-slate-400">{percent}%</span>
        <button
          type="button"
          aria-label="Zoom in article text"
          title="Zoom in"
          disabled={zoom >= MAX_ZOOM}
          onClick={() => setZoom((value) => Math.min(MAX_ZOOM, Math.round((value + STEP) * 10) / 10))}
          className="article-zoom-button"
        ><Plus size={15} /></button>
        <button
          type="button"
          aria-label="Reset article text size"
          title="Reset text size"
          disabled={zoom === 1}
          onClick={() => setZoom(1)}
          className="article-zoom-button ml-1"
        ><RotateCcw size={14} /></button>
      </div>
      <div className="article-zoom-content" data-reading-content>{children}</div>
    </section>
  );
}
