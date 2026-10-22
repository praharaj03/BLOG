import { notFound, redirect } from "next/navigation";
import { currentUser } from "@clerk/nextjs/server";
import { AdminVerificationForm } from "@/components/admin/AdminVerificationForm";
import { getAdminContext, getAdminIdentity } from "@/lib/auth";

export const metadata = {
  title: "Admin verification",
  robots: { index: false, follow: false },
};

export default async function AdminVerifyPage() {
  const identity = await getAdminIdentity();
  if (!identity) {
    // Keep the admin email check private; non-admins see the usual not-found page.
    if (!(await currentUser())) redirect("/sign-in?redirect_url=%2Fadmin");
    notFound();
  }
  if (await getAdminContext()) redirect("/admin");

  const [name, domain] = identity.email.split("@");
  const maskedEmail = name.length > 2
    ? `${name.slice(0, 2)}${"*".repeat(Math.min(name.length - 2, 6))}@${domain}`
    : identity.email;

  return (
    <div className="grid min-h-[70dvh] place-items-center px-4 py-16">
      <AdminVerificationForm email={maskedEmail} />
    </div>
  );
}
