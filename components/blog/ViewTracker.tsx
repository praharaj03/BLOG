"use client";

import { useEffect } from "react";

// Counts one view per browser tab session, not per render or reload.
export function ViewTracker({ postId }: { postId: string }) {
  useEffect(() => {
    const key = `viewed:${postId}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      // Storage blocked (private mode etc.): still count, the server is the source of truth.
    }
    const retryLater = () => { try { sessionStorage.removeItem(key); } catch {} };
    fetch(`/api/posts/${postId}/view`, { method: "POST", keepalive: true })
      .then((response) => { if (!response.ok) retryLater(); })
      .catch(retryLater);
  }, [postId]);

  return null;
}
