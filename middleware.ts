import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

// Admin pages require sign-in. Fine-grained admin-email checks happen on the
// server in every write API route and in the admin page itself.
const isAdminRoute = createRouteMatcher(["/admin(.*)"]);

export default clerkMiddleware(async (auth, req) => {
  if (isAdminRoute(req)) {
    await auth.protect();
  }
});

export const config = {
  matcher: ["/((?!_next|.*\\..*).*)", "/(api|trpc)(.*)", "/sw.js"],
};
