import { LoadingSpinner } from "@/components/ui/LoadingSpinner";

export default function Loading() {
  return (
    <div className="flex min-h-[65vh] items-center justify-center px-6" aria-busy="true">
      <LoadingSpinner size={28} text="Loading…" />
    </div>
  );
}
