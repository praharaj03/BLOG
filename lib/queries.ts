import { data } from "./data";

export const listPosts = data.listPosts;
export const getPostBySlug = data.getPostBySlug;
export const getPostByShareToken = data.getPostByShareToken;
export const getPostById = data.getPostById;
export const getRelatedPosts = data.getRelatedPosts;
export const getPostsByTopics = data.getPostsByTopics;
export const getPostReviews = data.getPostReviews;
export const getReviewSummary = data.getReviewSummary;
export const getPostComments = data.getPostComments;
export const hasLiked = data.hasLiked;
export const getAdminDashboard = data.getAdminDashboard;
export type { PublicPost, PublicReview, PublicComment } from "./data/mongodb/queries";
export { SORTS } from "./data/mongodb/queries";
