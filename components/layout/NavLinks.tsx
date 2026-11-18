"use client";

import { usePathname } from "next/navigation";

interface NavLink {
  href: string;
  label: string;
  external?: boolean;
}

export function NavLinks({ links }: { links: NavLink[] }) {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === "/") {
      return pathname === "/";
    }
    if (href.startsWith("/#")) {
      return pathname === "/";
    }
    const matching = links.filter((link) => !link.external && !link.href.includes("#") &&
      (pathname === link.href || pathname.startsWith(`${link.href}/`)));
    return matching.sort((a, b) => b.href.length - a.href.length)[0]?.href === href;
  };

  return (
    <>
      {links.map((l) => {
        const active = !l.external && !l.href.includes("#") && isActive(l.href);
        return (
          <a
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            {...(l.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className={`relative py-2 text-sm transition-colors ${
              active
                ? "font-medium text-green-400"
                : "text-slate-400 hover:text-ocean-300"
            }`}
          >
            {l.label}
            {active && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-green-400 rounded-full" />
            )}
          </a>
        );
      })}
    </>
  );
}
