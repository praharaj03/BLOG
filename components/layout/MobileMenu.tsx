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
        className="grid h-9 w-9 place-items-center rounded-full border border-stone-300 text-slate-200 transition hover:border-ocean-400"
      >
        {open ? <X size={18} /> : <Menu size={18} />}
      </button>

      <div
        className={`absolute inset-x-0 top-[4.25rem] origin-top rounded-2xl border border-stone-200 bg-trench shadow-xl shadow-black/30 transition-all duration-300 ${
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
              className="rounded-md px-4 py-3 text-slate-300 transition hover:bg-stone-100 hover:text-ocean-300"
            >
              {l.label}
            </a>
          ))}
        </nav>
      </div>
    </div>
  );
}
