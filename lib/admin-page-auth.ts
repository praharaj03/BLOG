import { notFound } from "next/navigation";
import { getAdminContext } from "@/lib/auth";

/** Keep admin pages private from signed-in accounts outside ADMIN_EMAIL. */
export async function requireAdminPageContext() {
  const context = await getAdminContext();
  if (context) return context;
  notFound();
}
