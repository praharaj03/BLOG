"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Menu, X } from "lucide-react";
import "./MobileMenu.css";

type NavLink = { href: string; label: string; external?: boolean };

export function MobileMenu({ links }: { links: NavLink[] }) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const onResize = () => {
      if (window.innerWidth >= 768) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-label={open ? "Close navigation menu" : "Open navigation menu"}
        aria-expanded={open}
        aria-controls="mobile-staggered-menu"
        onClick={() => setOpen((value) => !value)}
        className={`mobile-menu-toggle ${open ? "mobile-menu-toggle--open" : ""}`}
      >
        <span>{open ? "Close" : "Menu"}</span>
        {open ? <X size={19} aria-hidden="true" /> : <Menu size={19} aria-hidden="true" />}
      </button>

      {mounted ? createPortal(<div
        id="mobile-staggered-menu"
        className={`mobile-menu-overlay ${open ? "mobile-menu-overlay--open" : ""}`}
        aria-hidden={!open}
        inert={!open}
        onClick={() => setOpen(false)}
      >
        <div className="mobile-menu-layers" aria-hidden="true">
          <span /><span /><span />
        </div>
        <nav aria-label="Mobile navigation" className="mobile-menu-panel" onClick={(event) => event.stopPropagation()}>
          <p className="mobile-menu-kicker">Explore</p>
          <ul className="mobile-menu-list">
            {links.map((link, index) => (
              <li key={link.href} style={{ "--menu-index": index } as React.CSSProperties}>
                <a
                  href={link.href}
                  onClick={() => setOpen(false)}
                  {...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                >
                  <span className="mobile-menu-number">{String(index + 1).padStart(2, "0")}</span>
                  <span>{link.label}</span>
                </a>
              </li>
            ))}
          </ul>
          <p className="mobile-menu-caption">Ideas, insights, and stories across every topic.</p>
        </nav>
      </div>, document.body) : null}
    </div>
  );
}
