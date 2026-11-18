import { headers } from "next/headers";
import { safeAuthRedirect } from "./auth-navigation";

export type AuthSearchParams = Promise<{ redirect_url?: string; continue?: string; resume?: string }>;

export async function authPageParams(searchParams: AuthSearchParams) {
  const [params, requestHeaders] = await Promise.all([searchParams, headers()]);
  const host = requestHeaders.get("host") ?? "localhost:3000";
  const protocol = requestHeaders.get("x-forwarded-proto") === "https" ? "https" : "http";
  return { ...params, redirectTo: safeAuthRedirect(params.redirect_url, `${protocol}://${host}`) };
}
