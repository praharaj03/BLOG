import type { Metadata } from "next";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy",
  description: "How this blog handles account, comment, review, and usage data.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 pb-24 pt-14 sm:px-6 sm:pt-20">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ocean-300">Site information</p>
      <h1 className="mt-4 text-4xl font-semibold sm:text-5xl">Privacy</h1>
      <p className="mt-4 text-sm text-slate-500">Last updated October 22, 2026</p>
      <div className="md mt-8">
        <h2>Information this site stores</h2>
        <p>When you sign in, the site uses account details supplied by its authentication provider. If you participate, it stores your comments and reviews with your account identifier and the display name and profile image provided for your account. Likes are associated with your account.</p>
        <p>The site records post views as daily aggregate counts. It does not need an account to read public posts.</p>
        <h2>Images and service providers</h2>
        <p>Post cover images may be stored in Google Drive and delivered through this site. Authentication is provided by Clerk. These services process information as needed to provide their features under their own privacy terms.</p>
        <h2>Your choices</h2>
        <p>You can choose not to sign in or participate. You may delete your own comments and reviews using the controls shown on the site. For questions or requests about information associated with your account, contact {site.name}.</p>
        <h2>Contact</h2>
        <p><a href={`mailto:${site.email}`}>{site.email}</a></p>
      </div>
    </article>
  );
}
