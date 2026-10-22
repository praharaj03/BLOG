import { connectDB } from "./db";
import { Comment } from "./models/Comment";
import { Post } from "./models/Post";
import { Review } from "./models/Review";
import type { Types } from "mongoose";
import { refreshCommentCount, refreshReviewStats } from "./engagement";
import { serializeComment } from "./queries";

export type CommentAuthor = { userId: string; name: string; imageUrl: string };

export async function isPublishedPost(id: string) {
  await connectDB();
  return Boolean(await Post.exists({ _id: id, status: "published" }));
}

export async function createComment(postId: string, parentId: string | null, author: CommentAuthor, body: string) {
  await connectDB();
  if (!(await Post.exists({ _id: postId, status: "published" }))) return { error: "post-not-found" as const };
  if (parentId) {
    const parent = await Comment.findOne({ _id: parentId, postId }).select("parentId").lean<{ parentId: unknown }>();
    if (!parent) return { error: "parent-not-found" as const };
    if (parent.parentId) return { error: "nested-reply" as const };
  }
  const comment = await Comment.create({
    postId,
    parentId,
    userId: author.userId,
    authorName: author.name,
    authorImage: author.imageUrl,
    body,
  });
  await refreshCommentCount(postId);
  return { comment: serializeComment(comment.toObject()) };
}

export async function getCommentForDelete(id: string) {
  await connectDB();
  const comment = await Comment.findById(id).select("userId postId isDeleted").lean<{
    _id: Types.ObjectId;
    userId: string;
    postId: Types.ObjectId;
    isDeleted: boolean;
  } | null>();
  return comment ? { id: String(comment._id), userId: comment.userId, postId: String(comment.postId), isDeleted: comment.isDeleted } : null;
}

export async function softDeleteComment(id: string, postId: string) {
  await connectDB();
  await Comment.updateOne({ _id: id }, { $set: { isDeleted: true, body: "" } });
  await refreshCommentCount(postId);
}

export async function upsertReview(postId: string, author: CommentAuthor, rating: number, body: string) {
  await connectDB();
  if (!(await Post.exists({ _id: postId, status: "published" }))) return false;
  await Review.updateOne(
    { postId, userId: author.userId },
    {
      $set: { authorName: author.name, authorImage: author.imageUrl, rating, body },
      $setOnInsert: { postId, userId: author.userId },
    },
    { upsert: true },
  );
  await refreshReviewStats(postId);
  return true;
}

export async function getReviewForDelete(id: string) {
  await connectDB();
  const review = await Review.findById(id).select("userId postId").lean<{
    _id: Types.ObjectId;
    userId: string;
    postId: Types.ObjectId;
  } | null>();
  return review ? { id: String(review._id), userId: review.userId, postId: String(review.postId) } : null;
}

export async function deleteReview(id: string, postId: string) {
  await connectDB();
  await Review.deleteOne({ _id: id });
  await refreshReviewStats(postId);
}

export async function getPublishedSitemapEntries() {
  await connectDB();
  const posts = await Post.find({ status: "published" }).select("slug updatedAt").lean<{ slug: string; updatedAt: Date }[]>();
  return posts.map((post) => ({ slug: post.slug, updatedAt: post.updatedAt }));
}

