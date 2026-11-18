import { Types } from "mongoose";
import { randomUUID } from "node:crypto";
import { connectDB } from "./db";
import { Post, type PostDocument } from "./models/Post";
import { Review } from "./models/Review";
import { Comment } from "./models/Comment";
import { View } from "./models/View";
import { Like } from "./models/Like";
import type { SortKey, Topic } from "../../constants";
import { boundedInteger, dayKey } from "../../utils";
import { site } from "../../site";

const SORTS: Record<SortKey, Record<string, 1 | -1>> = {
  latest: { publishedAt: -1, _id: -1 },
  popular: { viewCount: -1, publishedAt: -1, _id: -1 },
  liked: { likeCount: -1, publishedAt: -1, _id: -1 },
  rated: { ratingAvg: -1, reviewCount: -1, publishedAt: -1, _id: -1 },
};

/* ---------- serializers: plain JSON-safe objects for RSC -> client props ---------- */

export function serializePost(p: PostDocument, includeShareToken = false) {
  return {
    id: String(p._id),
    title: p.title,
    authorName: p.authorName || site.name,
    slug: p.slug,
    ...(includeShareToken && p.shareToken ? { shareToken: p.shareToken } : {}),
    excerpt: p.excerpt,
    content: p.content,
    topic: p.topic as Topic,
    tags: [...(p.tags ?? [])],
    links: (p.links ?? []).map(({ label, url }) => ({ label, url })),
    coverFileId: p.coverImage?.fileId ?? null,
    coverUrl: p.coverImage?.url ?? null,
    coverAlt: p.coverImage?.alt ?? "",
    status: p.status,
    publishedAt: p.publishedAt ? p.publishedAt.toISOString() : null,
    readingTime: p.readingTime,
    viewCount: p.viewCount,
    likeCount: p.likeCount,
    commentCount: p.commentCount,
    reviewCount: p.reviewCount,
    ratingAvg: p.ratingAvg,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}
export type PublicPost = ReturnType<typeof serializePost>;

type ReviewLean = {
  _id: Types.ObjectId;
  userId: string;
  authorName: string;
  authorImage: string;
  rating: number;
  body: string;
  createdAt: Date;
};

export function serializeReview(r: ReviewLean) {
  return {
    id: String(r._id),
    userId: r.userId,
    authorName: r.authorName,
    authorImage: r.authorImage,
    rating: r.rating,
    body: r.body,
    createdAt: r.createdAt.toISOString(),
  };
}
export type PublicReview = ReturnType<typeof serializeReview>;

type CommentLean = {
  _id: Types.ObjectId;
  parentId: Types.ObjectId | null;
  userId: string;
  authorName: string;
  authorImage: string;
  body: string;
  isDeleted: boolean;
  createdAt: Date;
};

export function serializeComment(c: CommentLean) {
  return {
    id: String(c._id),
    parentId: c.parentId ? String(c.parentId) : null,
    userId: c.userId,
    authorName: c.authorName,
    authorImage: c.authorImage,
    body: c.isDeleted ? "" : c.body,
    isDeleted: c.isDeleted,
    createdAt: c.createdAt.toISOString(),
  };
}
export type PublicComment = ReturnType<typeof serializeComment>;

/* ---------- posts ---------- */

export async function listPosts(opts: {
  sort?: SortKey;
  topic?: Topic;
  q?: string;
  page?: number;
  limit?: number;
  skip?: number;
}) {
  await connectDB();
  const sort = opts.sort ?? "latest";
  const limit = boundedInteger(opts.limit, 9, 1, 24);
  const page = boundedInteger(opts.page, 1, 1, 1_000_000);
  const skip = boundedInteger(opts.skip, (page - 1) * limit, 0, 24_000_000);

  const filter: Record<string, unknown> = { status: "published" };
  if (opts.topic) filter.topic = opts.topic;
  if (opts.q) filter.$text = { $search: opts.q };

  const [docs, total] = await Promise.all([
    Post.find(filter)
      .select("-content")
      .sort(SORTS[sort])
      .skip(skip)
      .limit(limit)
      .lean<PostDocument[]>(),
    Post.countDocuments(filter),
  ]);

  return {
    items: docs.map((d) => ({ ...serializePost(d), content: "" })),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function getPostBySlug(slug: string, includeDrafts = false) {
  await connectDB();
  const filter: Record<string, unknown> = { slug };
  if (!includeDrafts) filter.status = "published";
  const doc = await Post.findOne(filter).lean<PostDocument>();
  if (!doc) return null;
  if (doc.shareToken) return serializePost(doc, true);
  const updated = await Post.findOneAndUpdate(
    { _id: doc._id, $or: [{ shareToken: { $exists: false } }, { shareToken: null }] },
    { $set: { shareToken: randomUUID() } },
    { new: true },
  ).lean<PostDocument>();
  if (updated) return serializePost(updated, true);
  const current = await Post.findById(doc._id).lean<PostDocument>();
  return current ? serializePost(current, true) : null;
}

export async function getPostByShareToken(token: string) {
  await connectDB();
  const doc = await Post.findOne({ shareToken: token, status: "published" }).lean<PostDocument>();
  return doc ? serializePost(doc, true) : null;
}

export async function getPostById(id: string) {
  await connectDB();
  const doc = await Post.findById(id).lean<PostDocument>();
  return doc ? serializePost(doc) : null;
}

export async function getRelatedPosts(postId: string, topic: Topic, tags: string[], limit = 3) {
  await connectDB();
  const safeLimit = Math.min(Math.max(limit, 1), 6);
  const filter: Record<string, unknown> = {
    status: "published",
    _id: { $ne: new Types.ObjectId(postId) },
  };
  const matches: Record<string, unknown>[] = [{ topic }];
  if (tags.length) matches.push({ tags: { $in: tags } });
  filter.$or = matches;

  let docs = await Post.find(filter).select("-content").sort({ publishedAt: -1 }).limit(safeLimit).lean<PostDocument[]>();
  if (docs.length < safeLimit) {
    const existing = docs.map((post) => post._id);
    const excluded = [new Types.ObjectId(postId), ...existing];
    const fallback = await Post.find({ status: "published", _id: { $nin: excluded } })
      .select("-content")
      .sort({ publishedAt: -1 })
      .limit(safeLimit - docs.length)
      .lean<PostDocument[]>();
    docs = [...docs, ...fallback];
  }
  return docs.map((post) => ({ ...serializePost(post), content: "" }));
}

export async function getPostsByTopics(): Promise<Record<string, PublicPost[]>> {
  await connectDB();
  const docs = await Post.find({ status: "published" })
    .select("-content")
    .sort({ publishedAt: -1 })
    .lean<PostDocument[]>();
  
  const postsByTopic: Record<string, PublicPost[]> = {};
  for (const doc of docs) {
    const post = { ...serializePost(doc), content: "" };
    if (!postsByTopic[post.topic]) {
      postsByTopic[post.topic] = [];
    }
    postsByTopic[post.topic].push(post);
  }
  
  // Return plain JSON-serializable object (all ObjectIds and Dates already converted by serializePost)
  return postsByTopic;
}

export async function getPostReviews(postId: string, limit = 50, userId?: string) {
  await connectDB();
  const docs = await Review.find({ postId })
    .sort({ createdAt: -1, _id: -1 })
    .limit(boundedInteger(limit, 50, 1, 100))
    .lean<ReviewLean[]>();
  if (userId && !docs.some((review) => review.userId === userId)) {
    const mine = await Review.findOne({ postId, userId }).lean<ReviewLean>();
    if (mine) docs.push(mine);
  }
  return docs.map(serializeReview);
}

export async function getReviewSummary(postId: string) {
  await connectDB();
  const post = await Post.findById(postId).select("ratingAvg reviewCount").lean<{ ratingAvg: number; reviewCount: number }>();
  return { avg: post?.ratingAvg ?? 0, count: post?.reviewCount ?? 0 };
}

export async function getPostComments(postId: string) {
  await connectDB();
  const docs = await Comment.find({ postId })
    .sort({ createdAt: 1 })
    .limit(1000)
    .lean<CommentLean[]>();
  return docs.map(serializeComment);
}

export async function hasLiked(postId: string, userId: string): Promise<boolean> {
  await connectDB();
  return Boolean(await Like.exists({ postId, userId }));
}

/* ---------- admin dashboard ---------- */

export async function getAdminDashboard() {
  await connectDB();

  const [totals] = await Post.aggregate<{
    posts: number;
    published: number;
    views: number;
    likes: number;
    comments: number;
    reviews: number;
  }>([
    {
      $group: {
        _id: null,
        posts: { $sum: 1 },
        published: { $sum: { $cond: [{ $eq: ["$status", "published"] }, 1, 0] } },
        views: { $sum: "$viewCount" },
        likes: { $sum: "$likeCount" },
        comments: { $sum: "$commentCount" },
        reviews: { $sum: "$reviewCount" },
      },
    },
  ]);

  // Last 14 UTC days, zero-filled so the chart has no gaps.
  const since = new Date();
  since.setUTCDate(since.getUTCDate() - 13);
  const sinceKey = dayKey(since);
  const rows = await View.aggregate<{ _id: string; views: number }>([
    { $match: { day: { $gte: sinceKey } } },
    { $group: { _id: "$day", views: { $sum: "$count" } } },
  ]);
  const byDay = new Map(rows.map((r) => [r._id, r.views]));
  const daily: { day: string; views: number }[] = [];
  for (let i = 0; i < 14; i++) {
    const d = new Date(since);
    d.setUTCDate(since.getUTCDate() + i);
    const key = dayKey(d);
    daily.push({ day: key, views: byDay.get(key) ?? 0 });
  }

  const posts = await Post.find({}).sort({ updatedAt: -1 }).lean<PostDocument[]>();

  return {
    totals: totals ?? { posts: 0, published: 0, views: 0, likes: 0, comments: 0, reviews: 0 },
    daily,
    posts: posts.map((post) => serializePost(post)),
  };
}

export { SORTS };
