import { Types } from "mongoose";
import { connectDB } from "./db";
import { Post } from "./models/Post";
import { Like } from "./models/Like";
import { Review } from "./models/Review";
import { Comment } from "./models/Comment";
import { View } from "./models/View";
import { dayKey } from "../../utils";

const oid = (id: string) => new Types.ObjectId(id);

/** Toggle a like. Race-safe: delete first, otherwise upsert, and only bump the counter on real changes. */
export async function toggleLike(postId: string, userId: string) {
  await connectDB();
  const id = oid(postId);

  const removed = await Like.deleteOne({ postId: id, userId });
  if (removed.deletedCount) {
    const p = await Post.findByIdAndUpdate(
      id,
      { $inc: { likeCount: -1 } },
      { new: true },
    ).lean<{ likeCount: number }>();
    return { liked: false, likeCount: Math.max(0, p?.likeCount ?? 0) };
  }

  const res = await Like.updateOne(
    { postId: id, userId },
    { $setOnInsert: { postId: id, userId } },
    { upsert: true },
  );
  if (res.upsertedCount) {
    const p = await Post.findByIdAndUpdate(
      id,
      { $inc: { likeCount: 1 } },
      { new: true },
    ).lean<{ likeCount: number }>();
    return { liked: true, likeCount: p?.likeCount ?? 0 };
  }

  const p = await Post.findById(id).select("likeCount").lean<{ likeCount: number }>();
  return { liked: true, likeCount: p?.likeCount ?? 0 };
}

/** Count a view: total on the post plus today's bucket for the stats chart. */
export async function recordView(postId: string) {
  await connectDB();
  const id = oid(postId);
  await Promise.all([
    Post.updateOne({ _id: id }, { $inc: { viewCount: 1 } }),
    View.updateOne({ postId: id, day: dayKey() }, { $inc: { count: 1 } }, { upsert: true }),
  ]);
}

/** Recalculate review aggregates from source of truth (cheap, always correct). */
export async function refreshReviewStats(postId: string) {
  await connectDB();
  const id = oid(postId);
  const [agg] = await Review.aggregate<{ count: number; sum: number }>([
    { $match: { postId: id } },
    { $group: { _id: null, count: { $sum: 1 }, sum: { $sum: "$rating" } } },
  ]);
  const count = agg?.count ?? 0;
  const sum = agg?.sum ?? 0;
  const avg = count ? Math.round((sum / count) * 10) / 10 : 0;
  await Post.updateOne({ _id: id }, { reviewCount: count, ratingSum: sum, ratingAvg: avg });
}

export async function refreshCommentCount(postId: string) {
  await connectDB();
  const id = oid(postId);
  const n = await Comment.countDocuments({ postId: id, isDeleted: false });
  await Post.updateOne({ _id: id }, { commentCount: n });
}
