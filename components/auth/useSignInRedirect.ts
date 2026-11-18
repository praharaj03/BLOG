"use client";

import { useRouter } from "next/navigation";
import { authHref } from "@/lib/auth-navigation";

export function useSignInRedirect() {
  const router = useRouter();
  return () => router.push(authHref("/sign-in", `${window.location.pathname}${window.location.search}${window.location.hash}`));
}
