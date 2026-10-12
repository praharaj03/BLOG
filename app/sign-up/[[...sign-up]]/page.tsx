import { SignUp } from "@clerk/nextjs";

export const metadata = { title: "Create account" };

export default function SignUpPage() {
  return (
    <div className="grid min-h-[70dvh] place-items-center px-4 py-16">
      <SignUp />
    </div>
  );
}
