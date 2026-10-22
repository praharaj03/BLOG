import { ArrowUpRight, Github, Linkedin, Mail, Twitter } from "lucide-react";
import { site } from "@/lib/site";

const icons = {
  github: Github,
  linkedin: Linkedin,
  twitter: Twitter,
} as const;

export function Footer() {
  return (
    <footer className="mx-auto mt-20 w-[calc(100%-1.5rem)] max-w-6xl rounded-t-[2.5rem] border border-b-0 border-white/[0.07] bg-trench/80">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-12 sm:px-8 md:grid-cols-3">
        <div>
          <p className="text-lg font-semibold text-slate-100">{site.name}</p>
          <p className="mt-2 max-w-xs text-sm leading-6 text-slate-500">{site.description}</p>
          <a
            href={site.portfolio}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-ghost mt-5"
          >
            View portfolio <ArrowUpRight size={15} />
          </a>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-ocean-300">Connect</p>
          <ul className="mt-4 space-y-3">
            {site.social.map((s) => {
              const Icon = icons[s.icon];
              return (
                <li key={s.label}>
                  <a
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex items-center gap-3 text-sm text-slate-400 transition hover:text-ocean-300"
                  >
                    <Icon size={16} className="text-ocean-400 transition group-hover:text-ocean-300" />
                    {s.label}
                  </a>
                </li>
              );
            })}
            <li>
              <a
                href={`mailto:${site.email}`}
                className="group inline-flex items-center gap-3 text-sm text-slate-400 transition hover:text-ocean-300"
              >
                <Mail size={16} className="text-ocean-400 transition group-hover:text-ocean-300" />
                Email me
              </a>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-ocean-300">Explore</p>
          <ul className="mt-4 space-y-3 text-sm text-slate-400">
            <li><a href="/" className="transition hover:text-ocean-300">All posts</a></li>
            <li><a href="/#topics" className="transition hover:text-ocean-300">Browse by topic</a></li>
            <li><a href="/about" className="transition hover:text-ocean-300">About</a></li>
            <li><a href="/privacy" className="transition hover:text-ocean-300">Privacy</a></li>
            <li><a href="/guidelines" className="transition hover:text-ocean-300">Comment guidelines</a></li>
            <li><a href="/sign-in" className="transition hover:text-ocean-300">Sign in to comment</a></li>
          </ul>
        </div>
      </div>

      <div>
        <p className="mx-auto max-w-6xl px-4 py-5 text-xs text-slate-600 sm:px-6">
          © {new Date().getFullYear()} {site.name}. Built with Next.js, MongoDB and Clerk.
        </p>
      </div>
    </footer>
  );
}
