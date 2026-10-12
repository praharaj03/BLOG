import { SignIn } from "@clerk/nextjs";

export const metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <div className="grid min-h-[70dvh] place-items-center px-4 py-16">
      <SignIn />
    </div>
  );
}
