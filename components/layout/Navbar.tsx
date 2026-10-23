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
    ...(!admin ? [{ href: "/request", label: "Request" }] : []),
    { href: "/about", label: "About" },
    ...(admin ? [
      { href: "/admin", label: "Dashboard" },
      { href: "/admin/posts/new", label: "New post" },
      { href: "/admin/requests", label: "Writing queue" },
    ] : []),
    { href: site.portfolio, label: "Portfolio", external: true },
  ];

  return (
    <header className="sticky top-3 z-50 mx-auto w-[calc(100%-1.5rem)] max-w-6xl rounded-full border border-white/[0.07] bg-abyss/90 shadow-lg shadow-black/20 backdrop-blur-xl sm:top-4 sm:w-[calc(100%-3rem)]">
      <div className="flex h-14 items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="group flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center border border-stone-300 font-serif text-sm font-semibold text-ocean-300">
            AP
          </span>
          <span className="text-sm font-semibold text-slate-100 transition group-hover:text-ocean-300 sm:text-base">
            {site.name}
          </span>
        </Link>

        <nav className="hidden items-center gap-5 lg:flex">
          {links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              {...(l.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              className="py-2 text-sm text-slate-400 transition-colors hover:text-ocean-300"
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
