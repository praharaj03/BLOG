import { AuthForm } from "@/components/auth/AuthForm";
import { authPageParams, type AuthSearchParams } from "@/lib/auth-page";

export const metadata = { title: "Sign in", robots: { index: false, follow: false } };

export default async function SignInPage({ searchParams }: { searchParams: AuthSearchParams }) {
  const params = await authPageParams(searchParams);
  return <AuthForm mode="sign-in" redirectTo={params.redirectTo} resume={params.resume === "1"} />;
}
