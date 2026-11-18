import * as queries from "./mongodb/queries";
import * as posts from "./mongodb/posts";
import * as engagement from "./mongodb/engagement";
import * as social from "./mongodb/social";

/**
 * Application persistence port. Adapters return plain application values and
 * keep their query language, models, and connection setup behind this boundary.
 * A future SQL or Supabase adapter should implement the same operations.
 */
const mongodb = {
  listPosts: queries.listPosts,
  getPostBySlug: queries.getPostBySlug,
  getPostByShareToken: queries.getPostByShareToken,
  getPostById: queries.getPostById,
  getRelatedPosts: queries.getRelatedPosts,
  getPostsByTopics: queries.getPostsByTopics,
  getPostReviews: queries.getPostReviews,
  getReviewSummary: queries.getReviewSummary,
  getPostComments: queries.getPostComments,
  hasLiked: queries.hasLiked,
  getAdminDashboard: queries.getAdminDashboard,
  createPost: posts.createPost,
  updatePost: posts.updatePost,
  deletePost: posts.deletePost,
  toggleLike: engagement.toggleLike,
  recordView: engagement.recordView,
  refreshReviewStats: engagement.refreshReviewStats,
  refreshCommentCount: engagement.refreshCommentCount,
  isPublishedPost: social.isPublishedPost,
  createComment: social.createComment,
  getCommentForDelete: social.getCommentForDelete,
  softDeleteComment: social.softDeleteComment,
  upsertReview: social.upsertReview,
  getReviewForDelete: social.getReviewForDelete,
  deleteReview: social.deleteReview,
  getPublishedSitemapEntries: social.getPublishedSitemapEntries,
};

export type DataProvider = typeof mongodb;

const providers: Record<string, DataProvider> = { mongodb };

export function getDataProvider(): DataProvider {
  const provider = process.env.DATA_PROVIDER?.trim().toLowerCase() || "mongodb";
  const adapter = providers[provider];
  if (!adapter) throw new Error(`DATA_PROVIDER "${provider}" is not registered. Add its adapter to lib/data/index.ts.`);
  return adapter;
}

export const data = getDataProvider();
