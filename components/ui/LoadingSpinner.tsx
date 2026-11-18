import { Loader2 } from "lucide-react";

export function LoadingSpinner({ size = 24, text }: { size?: number; text?: string }) {
  return (
    <div role="status" aria-live="polite" className="flex flex-col items-center justify-center gap-3">
      <Loader2 size={size} className="animate-spin text-ocean-400" aria-hidden="true" />
      {text ? <p className="text-sm text-slate-400">{text}</p> : <span className="sr-only">Loading…</span>}
    </div>
  );
}

export function LoadingOverlay() {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <LoadingSpinner size={32} text="Loading..." />
    </div>
  );
}

export function PostCardSkeleton() {
  return (
    <div className="card space-y-4 p-4 animate-pulse">
      <div className="aspect-video bg-white/[0.05] rounded-lg" />
      <div className="space-y-2">
        <div className="h-4 bg-white/[0.05] rounded w-3/4" />
        <div className="h-3 bg-white/[0.05] rounded w-full" />
        <div className="h-3 bg-white/[0.05] rounded w-2/3" />
      </div>
      <div className="flex gap-2">
        <div className="h-6 bg-white/[0.05] rounded-full w-16" />
        <div className="h-6 bg-white/[0.05] rounded-full w-16" />
      </div>
    </div>
  );
}

export function PostGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <PostCardSkeleton key={i} />
      ))}
    </div>
  );
}
