"use client";

import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";

type Link = { href: string; label: string; external?: boolean };

export function MobileMenu({ links }: { links: Link[] }) {
  const [open, setOpen] = useState(false);

  // Close on Escape and when the viewport grows past the mobile breakpoint.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onResize = () => window.innerWidth >= 768 && setOpen(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 text-slate-200 transition hover:border-ocean-400/40"
      >
        {open ? <X size={18} /> : <Menu size={18} />}
      </button>

      <div
        className={`absolute inset-x-0 top-16 origin-top border-b border-ocean-400/10 bg-abyss/95 backdrop-blur-xl transition-all duration-300 ${
          open ? "visible scale-y-100 opacity-100" : "invisible scale-y-95 opacity-0"
        }`}
      >
        <nav className="flex flex-col p-3">
          {links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              {...(l.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              className="rounded-lg px-4 py-3 text-slate-300 transition hover:bg-ocean-400/10 hover:text-ocean-200"
            >
              {l.label}
            </a>
          ))}
        </nav>
      </div>
    </div>
  );
}
