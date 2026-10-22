import { StatusMark } from "@/components/ui/StatusMark";

export default function Loading() {
  return (
    <div className="flex min-h-[65vh] items-center justify-center px-6" aria-busy="true">
      <StatusMark label="Loading" />
    </div>
  );
}
