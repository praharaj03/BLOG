import { connectDB } from "./db";
import { Post } from "./models/Post";
import { Like } from "./models/Like";
import { Review } from "./models/Review";
import { Comment } from "./models/Comment";
import { View } from "./models/View";
import { makeSlug, readingTime } from "../../utils";
import type { PostInput, PostPatch } from "../../validators";

/** Unique slug: "my-post", "my-post-2", ... Slugs stay stable after creation for SEO. */
async function uniqueSlug(title: string): Promise<string> {
  const base = makeSlug(title) || "post";
  let slug = base;
  let i = 2;
  while (await Post.exists({ slug })) {
    slug = `${base}-${i++}`;
  }
  return slug;
}

export async function createPost(
  input: PostInput,
  writingRequestId?: string,
  authorUserId?: string,
) {
  await connectDB();
  // The unique index arbitrates concurrent creates with the same title.
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const slug = await uniqueSlug(input.title);
      const doc = await Post.create({
        title: input.title,
        authorName: input.authorName,
        ...(writingRequestId ? { writingRequestId } : {}),
        ...(authorUserId ? { authorUserId } : {}),
        slug,
        excerpt: input.excerpt,
        content: input.content,
        topic: input.topic,
        tags: input.tags,
        links: input.links,
        coverImage: input.coverUrl
          ? { url: input.coverUrl, alt: input.coverAlt ?? "" }
          : input.coverFileId
            ? { fileId: input.coverFileId, alt: input.coverAlt ?? "" }
            : null,
        status: input.status,
        publishedAt: input.status === "published" ? new Date() : null,
        readingTime: readingTime(input.content),
      });
      return { id: String(doc._id), slug: doc.slug };
    } catch (error) {
      const duplicate = error as { code?: number; keyPattern?: { slug?: number } };
      if (duplicate.code !== 11000 || !duplicate.keyPattern?.slug) throw error;
    }
  }
  throw new Error("Could not create a unique post URL. Please try again.");
}

export async function updatePost(id: string, patch: PostPatch) {
  await connectDB();
  const post = await Post.findById(id);
  if (!post) return null;

  if (patch.title !== undefined) post.title = patch.title;
  if (patch.authorName !== undefined) post.authorName = patch.authorName;
  if (patch.excerpt !== undefined) post.excerpt = patch.excerpt;
  if (patch.topic !== undefined) post.topic = patch.topic;
  if (patch.tags !== undefined) post.tags = patch.tags;
  if (patch.links !== undefined) post.links = patch.links;
  if (patch.content !== undefined) {
    post.content = patch.content;
    post.readingTime = readingTime(patch.content);
  }
  if (patch.coverUrl !== undefined || patch.coverFileId !== undefined) {
    post.coverImage = patch.coverUrl
      ? { url: patch.coverUrl, alt: patch.coverAlt ?? post.coverImage?.alt ?? "" }
      : patch.coverFileId
        ? { fileId: patch.coverFileId, alt: patch.coverAlt ?? post.coverImage?.alt ?? "" }
        : null;
  } else if (patch.coverAlt !== undefined && post.coverImage) {
    post.coverImage.alt = patch.coverAlt;
  }
  if (patch.status !== undefined) {
    if (patch.status === "published" && !post.publishedAt) post.publishedAt = new Date();
    post.status = patch.status;
  }

  await post.save();
  return { slug: post.slug };
}

/** Removes the post and everything attached to it. */
export async function deletePost(id: string): Promise<boolean> {
  await connectDB();
  const post = await Post.findByIdAndDelete(id);
  if (!post) return false;
  await Promise.all([
    Like.deleteMany({ postId: id }),
    Review.deleteMany({ postId: id }),
    Comment.deleteMany({ postId: id }),
    View.deleteMany({ postId: id }),
  ]);
  return true;
}
