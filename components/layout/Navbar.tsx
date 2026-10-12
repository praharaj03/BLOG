import Link from "next/link";
import { SignedIn, SignedOut, SignInButton, UserButton } from "@clerk/nextjs";
import { isAdminUser } from "@/lib/auth";
import { site } from "@/lib/site";
import { MobileMenu } from "./MobileMenu";

export async function Navbar() {
  const admin = await isAdminUser();

  const links = [
    { href: "/", label: "Blog" },
    { href: "/#topics", label: "Topics" },
    ...(admin ? [{ href: "/admin", label: "Dashboard" }] : []),
    { href: site.portfolio, label: "Portfolio", external: true },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-ocean-400/10 bg-abyss/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="group flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-ocean-300 to-ocean-800 text-sm font-bold text-abyss">
            AP
          </span>
          <span className="text-sm font-semibold text-slate-100 transition group-hover:text-ocean-300 sm:text-base">
            {site.name}
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              {...(l.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              className="rounded-lg px-3 py-2 text-sm text-slate-400 transition duration-200 hover:bg-ocean-400/10 hover:text-ocean-200"
            >
              {l.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <SignedOut>
            <SignInButton mode="modal">
              <button className="btn-ghost hidden sm:inline-flex">Sign in</button>
            </SignInButton>
          </SignedOut>
          <SignedIn>
            <UserButton />
          </SignedIn>
          <MobileMenu links={links} />
        </div>
      </div>
    </header>
  );
}
