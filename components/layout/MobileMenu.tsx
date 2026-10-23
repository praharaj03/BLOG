"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Menu, X } from "lucide-react";
import "./MobileMenu.css";

type NavLink = { href: string; label: string; external?: boolean };

export function MobileMenu({ links }: { links: NavLink[] }) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const wasOpen = useRef(false);

  useEffect(() => {
    setMounted(true);
    const onResize = () => {
      if (window.innerWidth >= 1024) setOpen(false);
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
    };
  }, []);

  useEffect(() => {
    if (!open) {
      if (wasOpen.current && window.matchMedia("(max-width: 1023px)").matches) toggleRef.current?.focus();
      wasOpen.current = false;
      return;
    }
    wasOpen.current = true;
    const focusable = () => Array.from(panelRef.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])') ?? []);
    focusable()[0]?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusable();
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  return (
    <div className="lg:hidden">
      <button
        ref={toggleRef}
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
        <nav ref={panelRef} aria-label="Mobile navigation" className="mobile-menu-panel" onClick={(event) => event.stopPropagation()}>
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
