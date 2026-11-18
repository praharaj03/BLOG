import { AuthForm } from "@/components/auth/AuthForm";
import { authPageParams, type AuthSearchParams } from "@/lib/auth-page";

export const metadata = { title: "Create account", robots: { index: false, follow: false } };

export default async function SignUpPage({ searchParams }: { searchParams: AuthSearchParams }) {
  const params = await authPageParams(searchParams);
  return <AuthForm mode="sign-up" redirectTo={params.redirectTo} completeSignUp={params.continue === "1"} />;
}
