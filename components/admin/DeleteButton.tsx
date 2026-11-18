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
    try {
      const res = await fetch(`/api/posts/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      if (redirectTo) router.push(redirectTo);
      router.refresh();
    } catch {
      window.alert("Could not delete the post. Please try again.");
    } finally {
      setBusy(false);
    }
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
