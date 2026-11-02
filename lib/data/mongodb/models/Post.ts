import { Schema, model, models, type Model, type Types } from "mongoose";
import { randomUUID } from "node:crypto";
import { TOPICS, type Topic } from "@/lib/constants";
import { site } from "@/lib/site";

export interface PostAttrs {
  title: string;
  authorName: string;
  writingRequestId?: string;
  authorUserId?: string;
  slug: string;
  shareToken?: string;
  excerpt: string;
  content: string;
  topic: Topic;
  tags: string[];
  links: { label: string; url: string }[];
  coverImage: { fileId?: string; url?: string; alt: string } | null;
  status: "draft" | "published";
  publishedAt: Date | null;
  readingTime: number;
  // Denormalized counters: kept in sync by lib/engagement.ts so lists sort without joins.
  viewCount: number;
  likeCount: number;
  commentCount: number;
  reviewCount: number;
  ratingSum: number;
  ratingAvg: number;
}

export type PostDocument = PostAttrs & {
  _id: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
};

const postSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    authorName: { type: String, required: true, trim: true, maxlength: 120, default: site.name },
    writingRequestId: { type: String, sparse: true, unique: true },
    authorUserId: { type: String, index: true },
    slug: { type: String, required: true, unique: true, index: true },
    shareToken: { type: String, default: () => randomUUID() },
    excerpt: { type: String, default: "", maxlength: 320 },
    content: { type: String, required: true },
    topic: { type: String, enum: TOPICS, required: true, index: true },
    tags: { type: [String], default: [], index: true },
    links: {
      type: [{ label: { type: String, required: true, trim: true, maxlength: 80 }, url: { type: String, required: true, trim: true, maxlength: 2048 } }],
      default: [],
      validate: [(value: unknown[]) => value.length <= 10, "A post can have at most 10 links"],
    },
    coverImage: {
      type: { fileId: String, url: String, alt: String },
      default: null,
    },
    status: { type: String, enum: ["draft", "published"], default: "draft", index: true },
    publishedAt: { type: Date, default: null },
    readingTime: { type: Number, default: 1 },
    viewCount: { type: Number, default: 0 },
    likeCount: { type: Number, default: 0 },
    commentCount: { type: Number, default: 0 },
    reviewCount: { type: Number, default: 0 },
    ratingSum: { type: Number, default: 0 },
    ratingAvg: { type: Number, default: 0 },
  },
  { timestamps: true },
);

postSchema.index({ status: 1, publishedAt: -1 });
postSchema.index(
  { shareToken: 1 },
  { unique: true, partialFilterExpression: { shareToken: { $type: "string" } } },
);
postSchema.index({ status: 1, viewCount: -1 });
postSchema.index({ status: 1, likeCount: -1 });
postSchema.index({ status: 1, ratingAvg: -1, reviewCount: -1 });
postSchema.index(
  { title: "text", excerpt: "text", tags: "text" },
  { weights: { title: 10, tags: 5, excerpt: 2 }, name: "post_text" },
);

export const Post =
  (models.Post as Model<PostAttrs>) || model<PostAttrs>("Post", postSchema);
