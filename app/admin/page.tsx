import Link from "next/link";
import { BarChart3, Eye, Heart, MessageCircle, Pencil, Plus, Star, FileText } from "lucide-react";
import { requireAdminPageContext } from "@/lib/admin-page-auth";
import { getAdminDashboard } from "@/lib/queries";
import { compact, formatDate } from "@/lib/utils";
import { DeleteButton } from "@/components/admin/DeleteButton";

export const metadata = { title: "Dashboard", robots: { index: false, follow: false } };

export default async function AdminDashboard() {
  // Non-admins get a 404.
  await requireAdminPageContext();

  const { totals, daily, posts } = await getAdminDashboard();
  const maxDaily = Math.max(1, ...daily.map((d) => d.views));

  const cards = [
    { label: "Posts", value: totals.posts, sub: `${totals.published} published`, icon: FileText },
    { label: "Views", value: totals.views, icon: Eye },
    { label: "Likes", value: totals.likes, icon: Heart },
    { label: "Comments", value: totals.comments, icon: MessageCircle },
    { label: "Reviews", value: totals.reviews, icon: Star },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 pb-24 pt-10 sm:px-6 sm:pt-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-ocean-300">Dashboard</p>
          <h1 className="mt-2 text-3xl font-bold">Your blog at a glance</h1>
        </div>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <Link href="/admin/requests" className="btn-ghost w-full sm:w-auto">Writing requests</Link>
          <Link href="/admin/posts/new" className="btn w-full sm:w-auto">
            <Plus size={16} /> New post
          </Link>
        </div>
      </div>

      <section className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-5">
        {cards.map((c) => (
          <div key={c.label} className="card p-5">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs uppercase tracking-wider">{c.label}</span>
              <c.icon size={16} className="text-ocean-400/70" />
            </div>
            <p className="mt-3 text-2xl font-semibold tabular-nums text-slate-50">{compact(c.value)}</p>
            {c.sub ? <p className="mt-1 text-xs text-slate-500">{c.sub}</p> : null}
          </div>
        ))}
      </section>

      <section className="card mt-6 p-6">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <BarChart3 size={18} className="text-ocean-400" /> Views · last 14 days
          </h2>
          <span className="text-xs text-slate-500">UTC</span>
        </div>
        <div className="mt-6 flex h-40 items-end gap-2" role="img" aria-label="Daily views bar chart">
          {daily.map((d) => (
            <div key={d.day} className="group flex h-full flex-1 flex-col justify-end">
              <div
                title={`${d.day}: ${d.views} views`}
                className="relative rounded-t-md bg-gradient-to-t from-ocean-800 to-ocean-300/80 transition-all duration-500 group-hover:from-ocean-600 group-hover:to-ocean-200"
                style={{ height: `${Math.max(3, (d.views / maxDaily) * 100)}%` }}
              />
            </div>
          ))}
        </div>
        <div className="mt-2 flex justify-between text-[10px] text-slate-600">
          <span>{daily[0]?.day}</span>
          <span>{daily[daily.length - 1]?.day}</span>
        </div>
      </section>

      <section className="card mt-6 overflow-hidden">
        <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-4">
          <h2 className="text-lg font-semibold">Posts</h2>
          <span className="text-xs text-slate-500">{posts.length} total</span>
        </div>

        {posts.length === 0 ? (
          <p className="px-5 py-14 text-center text-sm text-slate-500">No posts yet. Write your first one.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="text-left text-xs uppercase tracking-wider text-slate-500">
                <tr className="border-b border-white/[0.06]">
                  <th className="px-5 py-3 font-medium">Title</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="px-3 py-3 text-right font-medium">Views</th>
                  <th className="px-3 py-3 text-right font-medium">Likes</th>
                  <th className="px-3 py-3 text-right font-medium">Comments</th>
                  <th className="px-3 py-3 text-right font-medium">Rating</th>
                  <th className="px-3 py-3 font-medium">Updated</th>
                  <th className="px-5 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {posts.map((p) => (
                  <tr key={p.id} className="border-b border-white/[0.04] transition hover:bg-ocean-400/[0.03]">
                    <td className="px-5 py-4">
                      <Link href={p.status === "published" ? `/blog/${p.slug}` : `/admin/posts/${p.id}/edit`} className="font-medium text-slate-200 hover:text-ocean-200">
                        {p.title}
                      </Link>
                      <p className="mt-0.5 text-xs text-slate-500">{p.topic}</p>
                    </td>
                    <td className="px-3 py-4">
                      <span className={`chip ${p.status === "published" ? "border-emerald-400/30 text-emerald-300" : "border-amber-400/30 text-amber-300"}`}>
                        {p.status}
                      </span>
                    </td>
                    <td className="px-3 py-4 text-right tabular-nums">{compact(p.viewCount)}</td>
                    <td className="px-3 py-4 text-right tabular-nums">{compact(p.likeCount)}</td>
                    <td className="px-3 py-4 text-right tabular-nums">{compact(p.commentCount)}</td>
                    <td className="px-3 py-4 text-right tabular-nums">
                      {p.reviewCount ? (
                        <span className="text-ocean-300">{p.ratingAvg.toFixed(1)} <span className="text-slate-600">({p.reviewCount})</span></span>
                      ) : (
                        <span className="text-slate-600">—</span>
                      )}
                    </td>
                    <td className="px-3 py-4 text-slate-500">{formatDate(p.updatedAt)}</td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <Link href={`/admin/posts/${p.id}/edit`} className="btn-ghost !px-2.5 !py-2" aria-label="Edit post">
                          <Pencil size={14} />
                        </Link>
                        <DeleteButton id={p.id} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
