import { currentUser } from "@clerk/nextjs/server";

export type AdminContext = { userId: string; email: string };

export type Identity = { userId: string; name: string; imageUrl: string };

/**
 * Returns the admin context only when the signed-in user's PRIMARY, VERIFIED
 * email equals ADMIN_EMAIL. Every write endpoint calls this; the UI hiding
 * buttons is never the only protection.
 */
export async function getAdminContext(): Promise<AdminContext | null> {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!adminEmail) return null;

  const user = await currentUser();
  if (!user) return null;

  const primary = user.emailAddresses.find((e) => e.id === user.primaryEmailAddressId);
  const email = primary?.emailAddress?.toLowerCase();

  if (!email || email !== adminEmail || primary?.verification?.status !== "verified") {
    return null;
  }
  return { userId: user.id, email };
}

export async function isAdminUser(): Promise<boolean> {
  return (await getAdminContext()) !== null;
}

/** Any signed-in user (viewer or admin). Returns null for guests. */
export async function getIdentity(): Promise<Identity | null> {
  const user = await currentUser();
  if (!user) return null;
  const name =
    [user.firstName, user.lastName].filter(Boolean).join(" ") || user.username || "Reader";
  return { userId: user.id, name, imageUrl: user.imageUrl ?? "" };
}
