import { z } from "zod";
import { TOPICS } from "./constants";
import { site } from "./site";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

export const postInput = z.object({
  title: z.string().trim().min(3).max(160),
  authorName: z.string().trim().min(1).max(120).default(site.name),
  excerpt: z.string().trim().max(320).default(""),
  content: z
    .string()
    .min(20)
    .max(200_000)
    .refine(
      (content) => content.replace(/<[^>]*>/g, " ").replace(/&nbsp;|&#160;/gi, " ").trim().length >= 20,
      "Content must contain at least 20 characters of text",
    ),
  topic: z.enum(TOPICS),
  tags: z.array(z.string().trim().toLowerCase().min(1).max(30)).max(10).default([]),
  links: z.array(z.object({
    label: z.string().trim().min(1).max(80),
    url: z.string().url().max(2048).refine((value) => /^https?:\/\//i.test(value), "Links must use HTTP or HTTPS"),
  })).max(10).default([]),
  coverFileId: z.string().regex(/^[\w-]{10,}$/).nullable().optional(),
  coverUrl: z.string().url().refine((value) => /^https?:\/\//i.test(value), "Image link must use HTTP or HTTPS").nullable().optional(),
  coverAlt: z.string().trim().max(200).optional().default(""),
  status: z.enum(["draft", "published"]).default("draft"),
});

export const writingDraftInput = z.object({
  title: z.string().trim().max(160).default(""),
  authorName: z.string().trim().min(1).max(120).default(site.name),
  excerpt: z.string().trim().max(320).default(""),
  content: z.string().max(200_000).default(""),
  topic: z.enum(TOPICS).default("Engineering"),
  tags: z.array(z.string().trim().toLowerCase().max(30)).max(10).default([]),
  links: z.array(z.object({
    label: z.string().trim().max(80),
    url: z.string().trim().max(2048),
  })).max(10).default([]),
  coverFileId: z.string().regex(/^[\w-]{10,}$/).nullable().optional(),
  coverUrl: z.string().trim().max(2048).nullable().optional(),
  coverAlt: z.string().trim().max(200).optional().default(""),
  status: z.literal("draft").default("draft"),
});

// Updates must never apply creation defaults to fields the caller omitted.
export const postPatch = postInput.partial().extend({
  authorName: postInput.shape.authorName.removeDefault().optional(),
  excerpt: postInput.shape.excerpt.removeDefault().optional(),
  tags: postInput.shape.tags.removeDefault().optional(),
  links: postInput.shape.links.removeDefault().optional(),
  coverAlt: postInput.shape.coverAlt.removeDefault().optional(),
  status: postInput.shape.status.removeDefault().optional(),
});

export const commentInput = z.object({
  body: z.string().trim().min(1).max(1000),
  parentId: objectId.nullable().optional(),
});

export const reviewInput = z.object({
  rating: z.number().int().min(1).max(5),
  body: z.string().trim().max(1000).default(""),
});

export type PostInput = z.infer<typeof postInput>;
export type PostPatch = z.infer<typeof postPatch>;
export type WritingDraftInput = z.infer<typeof writingDraftInput>;
