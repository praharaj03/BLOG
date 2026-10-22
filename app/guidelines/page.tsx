import type { Metadata } from "next";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Comment Guidelines",
  description: "Guidelines for thoughtful, useful discussion on the blog.",
  alternates: { canonical: "/guidelines" },
};

export default function GuidelinesPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 pb-24 pt-14 sm:px-6 sm:pt-20">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ocean-300">Community</p>
      <h1 className="mt-4 text-4xl font-semibold sm:text-5xl">Comment guidelines</h1>
      <div className="md mt-8">
        <p>Comments are welcome when they add a question, a useful perspective, or a respectful disagreement. Help keep discussion readable and relevant to the post.</p>
        <ul>
          <li>Be respectful of the author and other readers.</li>
          <li>Critique ideas without attacking people.</li>
          <li>Do not post spam, harassment, threats, or someone else’s private information.</li>
          <li>Share links only when they are relevant and safe for readers.</li>
        </ul>
        <p>The site owner may remove comments that break these guidelines. Questions can be sent to <a href={`mailto:${site.email}`}>{site.email}</a>.</p>
      </div>
    </article>
  );
}
