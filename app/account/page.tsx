import { currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { AccountSettings } from "@/components/auth/AccountSettings";

export const metadata = { title: "Account settings", robots: { index: false, follow: false } };

export default async function AccountPage() {
  const user = await currentUser();
  if (!user) redirect("/sign-in?redirect_url=%2Faccount");
  return <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
    <p className="text-xs uppercase tracking-widest text-ocean-300">Your account</p>
    <h1 className="mt-3 text-3xl font-semibold">Account settings</h1>
    <AccountSettings firstName={user.firstName ?? ""} lastName={user.lastName ?? ""} />
  </div>;
}
