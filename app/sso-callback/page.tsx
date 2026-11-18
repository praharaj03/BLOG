import { OAuthCallback } from "@/components/auth/OAuthCallback";
import { authPageParams, type AuthSearchParams } from "@/lib/auth-page";

export const metadata = { title: "Signing in", robots: { index: false, follow: false } };

export default async function CallbackPage({ searchParams }: { searchParams: AuthSearchParams }) {
  const { redirectTo } = await authPageParams(searchParams);
  return <OAuthCallback redirectTo={redirectTo} />;
}
