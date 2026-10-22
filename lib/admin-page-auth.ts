import { notFound, redirect } from "next/navigation";
import { getAdminContext, getAdminIdentity } from "@/lib/auth";

/** Page guard: eligible admins without the 72-hour email-code session go to OTP. */
export async function requireAdminPageContext() {
  const context = await getAdminContext();
  if (context) return context;
  if (await getAdminIdentity()) redirect("/admin-verify");
  notFound();
}
