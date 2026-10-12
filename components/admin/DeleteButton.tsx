"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";

export function DeleteButton({ id, redirectTo }: { id: string; redirectTo?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function onDelete() {
    if (!window.confirm("Delete this post? Its likes, comments, reviews and stats will be removed too.")) {
      return;
    }
    setBusy(true);
    const res = await fetch(`/api/posts/${id}`, { method: "DELETE" });
    setBusy(false);
    if (!res.ok) {
      window.alert("Could not delete the post. Please try again.");
      return;
    }
    if (redirectTo) router.push(redirectTo);
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={onDelete}
      disabled={busy}
      aria-label="Delete post"
      className="btn-danger !px-2.5 !py-2"
    >
      <Trash2 size={14} />
    </button>
  );
}
