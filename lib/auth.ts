import { auth, currentUser } from "@clerk/nextjs/server";
import { getAdminSessionClaims } from "@/lib/admin-session";

export type AdminContext = { userId: string; email: string; sessionId: string };
export type AdminIdentity = AdminContext;

export type Identity = { userId: string; name: string; imageUrl: string };

/** The signed-in account identity eligible for admin verification. */
export async function getAdminIdentity(): Promise<AdminIdentity | null> {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!adminEmail) return null;

  const [{ userId, sessionId }, user] = await Promise.all([auth(), currentUser()]);
  if (!userId || !sessionId || !user || user.id !== userId) return null;

  const primary = user.emailAddresses.find((e) => e.id === user.primaryEmailAddressId);
  const email = primary?.emailAddress?.toLowerCase();

  if (!email || email !== adminEmail || primary?.verification?.status !== "verified") {
    return null;
  }
  return { userId, email, sessionId };
}

/**
 * Admin access requires a verified Clerk identity and a signed, HttpOnly
 * email-code session tied to the current Clerk session and expiring in 72h.
 */
export async function getAdminContext(): Promise<AdminContext | null> {
  const identity = await getAdminIdentity();
  if (!identity) return null;

  const adminSession = await getAdminSessionClaims();
  if (
    !adminSession ||
    adminSession.sub !== identity.userId ||
    adminSession.email !== identity.email ||
    adminSession.sid !== identity.sessionId
  ) return null;

  return identity;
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
