import { randomUUID } from "node:crypto";
import { connectDB } from "@/lib/data/mongodb/db";
import { Post } from "@/lib/data/mongodb/models/Post";
import { Review } from "@/lib/data/mongodb/models/Review";
import {
  WritingBan,
  WritingRequest,
  type WritingRequestAttrs,
  type WritingRequestDocument,
  type WritingRequestStatus,
} from "@/lib/data/mongodb/models/WritingRequest";
import { createPost } from "@/lib/data/mongodb/posts";
import { site } from "@/lib/site";
import type { PostInput } from "@/lib/validators";
import { remainingWritingDrafts } from "@/lib/writing-drafts";

const serialize = (request: WritingRequestAttrs & { _id: import("mongoose").Types.ObjectId; updatedAt?: Date }) => ({
  id: String(request._id),
  userId: request.userId,
  name: request.name,
  email: request.email,
  status: request.status,
  active: request.active,
  draft: request.draft,
  drafts: [
    ...(request.drafts ?? []).map((entry) => ({
      id: entry.id,
      title: entry.post.title || "Untitled draft",
      post: entry.post,
      updatedAt: entry.updatedAt.toISOString(),
      revision: entry.revision ?? 0,
    })),
    ...(request.draft && request.status === "writing"
      ? [{ id: "legacy", title: request.draft.title || "Untitled draft", post: request.draft, revision: request.legacyDraftRevision ?? 0, updatedAt: (request.updatedAt ?? request.requestedAt).toISOString() }]
      : []),
  ],
  postId: request.postId,
  participantComment: request.participantComment,
  requestedAt: request.requestedAt.toISOString(),
  submittedAt: request.submittedAt?.toISOString() ?? null,
  resolvedAt: request.resolvedAt?.toISOString() ?? null,
});

export async function isWritingBanned(userId: string) {
  await connectDB();
  return Boolean(await WritingBan.exists({ userId }));
}

export async function getMyWritingRequest(userId: string) {
  await connectDB();
  const request = await WritingRequest.findOne({ userId, active: true }).lean<WritingRequestDocument>();
  return request ? serialize(request) : null;
}

export async function requestWritingAccess(identity: { userId: string; name: string; email: string }) {
  await connectDB();
  if (!identity.email) throw new Error("A verified email address is required to request writing access.");
  if (await WritingBan.exists({ userId: identity.userId })) {
    throw new Error("Your writing access has been restricted.");
  }
  const existing = await WritingRequest.findOne({ userId: identity.userId, active: true }).lean();
  if (existing) throw new Error("You already have an active writing request.");

  const previous = await WritingRequest.findOne({ userId: identity.userId, active: false })
    .sort({ updatedAt: -1, _id: -1 }).lean<WritingRequestDocument>();
  const carriedDrafts = previous ? previous.status === "published" ? remainingWritingDrafts(previous) : previous.drafts ?? [] : [];
  const legacyDraft = previous && previous.status !== "published" && previous.draft &&
    !carriedDrafts.some((entry) => entry.post.title === previous.draft?.title && entry.post.content === previous.draft?.content)
    ? previous.draft : null;

  const request = await WritingRequest.create({
    userId: identity.userId,
    name: identity.name.slice(0, 120),
    email: identity.email.slice(0, 320),
    drafts: carriedDrafts,
    draft: legacyDraft,
  });
  return String(request._id);
}

export async function saveWritingDraft(
  userId: string,
  draft: PostInput,
  submit: boolean,
  participantComment?: string,
  selectedDraftId?: string,
  expectedRevision?: number,
) {
  await connectDB();
  if (await WritingBan.exists({ userId })) throw new Error("Your writing access has been restricted.");

  if (!selectedDraftId) throw new Error("Create or select a draft before saving.");
  const draftId = selectedDraftId;
  const update: Record<string, unknown> = {};
  const increment: Record<string, number> = {};
  const selectedPost = { ...draft, status: "draft" as const };
  const filter: Record<string, unknown> = { userId, active: true, status: "writing" };
  if (draftId === "legacy") {
    filter.draft = { $ne: null };
    update.draft = selectedPost;
    if (expectedRevision !== undefined) filter.$or = [{ legacyDraftRevision: expectedRevision }, ...(expectedRevision === 0 ? [{ legacyDraftRevision: { $exists: false } }] : [])];
    increment.legacyDraftRevision = 1;
  } else {
    filter.drafts = { $elemMatch: { id: draftId, ...(expectedRevision === undefined ? {} : {
      $or: [{ revision: expectedRevision }, ...(expectedRevision === 0 ? [{ revision: { $exists: false } }] : [])],
    }) } };
    update["drafts.$.post"] = selectedPost;
    update["drafts.$.updatedAt"] = new Date();
    increment["drafts.$.revision"] = 1;
  }
  if (participantComment !== undefined) {
    update.participantComment = participantComment.slice(0, 1000);
  }
  if (submit) {
    update.draft = selectedPost;
    update.status = "submitted";
    update.submittedAt = new Date();
    update.submittedDraftId = draftId;
  }
  const request = await WritingRequest.findOneAndUpdate(
    filter,
    { $set: update, $inc: increment },
    { new: true },
  ).lean<WritingRequestDocument>();
  if (!request) throw new Error("This draft changed in another tab or can no longer be edited. Reload before saving again.");
  const draftRevision = draftId === "legacy" ? request.legacyDraftRevision ?? 0 : request.drafts.find((entry) => entry.id === draftId)?.revision ?? 0;
  return { ...serialize(request), draftId, draftRevision };
}

export async function createWritingDraft(userId: string, name: string) {
  await connectDB();
  if (await WritingBan.exists({ userId })) throw new Error("Your writing access has been restricted.");
  const id = randomUUID();
  const entry = {
    id,
    post: { ...defaultWriterPost(name), status: "draft" as const },
    updatedAt: new Date(),
    revision: 0,
  };
  const request = await WritingRequest.findOneAndUpdate(
    {
      userId,
      active: true,
      status: "writing",
      $expr: {
        $lt: [
          {
            $add: [
              { $size: { $ifNull: ["$drafts", []] } },
              { $cond: [{ $ne: [{ $ifNull: ["$draft", null] }, null] }, 1, 0] },
            ],
          },
          3,
        ],
      },
    },
    { $push: { drafts: entry } },
    { new: true },
  );
  if (!request) {
    const hasWritingAccess = await WritingRequest.exists({ userId, active: true, status: "writing" });
    if (!hasWritingAccess) throw new Error("There is no approved writing request to update.");
    throw new Error("You can have up to 3 drafts. Delete or submit a draft before creating another.");
  }
  return { id };
}

export async function deleteWritingDraft(userId: string, draftId: string) {
  await connectDB();
  const filter: Record<string, unknown> = { userId, active: true, status: "writing" };
  const update: Record<string, unknown> = {};
  if (draftId === "legacy") {
    filter.draft = { $ne: null };
    update.$set = { draft: null };
  } else {
    filter["drafts.id"] = draftId;
    update.$pull = { drafts: { id: draftId } };
  }
  const result = await WritingRequest.updateOne(filter, update);
  return result.modifiedCount > 0;
}

export async function getAdminWritingQueues() {
  await connectDB();
  const [requests, submissions, bans, approvedHistory, allPosts] = await Promise.all([
    WritingRequest.find({ active: true, status: "requested" })
      .sort({ requestedAt: 1, _id: 1 })
      .lean<WritingRequestDocument[]>(),
    WritingRequest.find({ active: true, status: "submitted" })
      .sort({ submittedAt: 1, _id: 1 })
      .lean<WritingRequestDocument[]>(),
    WritingBan.find({}).sort({ bannedAt: -1 }).lean(),
    WritingRequest.find({
      $or: [
        { status: { $in: ["writing", "submitted", "published"] } },
        { approvedAt: { $ne: null } },
      ],
    })
      .sort({ requestedAt: -1 })
      .lean<WritingRequestDocument[]>(),
    Post.find({})
      .select("_id title slug authorName authorUserId status updatedAt")
      .sort({ updatedAt: -1 })
      .lean<{
        _id: import("mongoose").Types.ObjectId;
        title: string;
        slug: string;
        authorName?: string;
        authorUserId?: string;
        status: "draft" | "published";
        updatedAt: Date;
      }[]>(),
  ]);
  const participants = new Map<string, { userId: string; requestId: string; name: string; email: string }>();
  for (const request of approvedHistory) {
    if (!participants.has(request.userId)) {
      participants.set(request.userId, {
        userId: request.userId,
        requestId: String(request._id),
        name: request.name,
        email: request.email,
      });
    }
  }
  const ids = [...participants.keys()];
  const participantPosts = ids.length
    ? await Post.find({ authorUserId: { $in: ids } })
      .select("_id authorUserId status")
      .lean<{ _id: import("mongoose").Types.ObjectId; authorUserId: string; status: string }[]>()
    : [];
  const postIdsByUser = new Map<string, string[]>();
  const publishedCounts = new Map<string, number>();
  for (const post of participantPosts) {
    if (!postIdsByUser.has(post.authorUserId)) postIdsByUser.set(post.authorUserId, []);
    postIdsByUser.get(post.authorUserId)!.push(String(post._id));
    if (post.status === "published") {
      publishedCounts.set(post.authorUserId, (publishedCounts.get(post.authorUserId) ?? 0) + 1);
    }
  }
  const postIds = participantPosts.map((post) => post._id);
  const ratings = postIds.length
    ? await Review.aggregate<{ _id: import("mongoose").Types.ObjectId; average: number }>([
      { $match: { postId: { $in: postIds } } },
      { $group: { _id: "$postId", average: { $avg: "$rating" } } },
    ])
    : [];
  const ratingByPost = new Map(ratings.map((rating) => [String(rating._id), rating.average]));
  const bannedUsers = new Set(bans.map((ban) => ban.userId));
  return {
    requests: requests.map(serialize),
    submissions: submissions.map(serialize),
    bans: bans.map((ban) => ({
      userId: ban.userId,
      name: ban.name,
      email: ban.email,
      bannedAt: ban.bannedAt.toISOString(),
    })),
    participants: [...participants.values()].map((participant) => {
      const postIdsForUser = postIdsByUser.get(participant.userId) ?? [];
      const averages = postIdsForUser
        .map((postId) => ratingByPost.get(postId))
        .filter((rating): rating is number => typeof rating === "number");
      return {
        ...participant,
        publishedCount: publishedCounts.get(participant.userId) ?? 0,
        pendingCount: submissions.filter((submission) => submission.userId === participant.userId).length,
        averageRating: averages.length
          ? averages.reduce((sum, rating) => sum + rating, 0) / averages.length
          : null,
        banned: bannedUsers.has(participant.userId),
      };
    }),
    posts: allPosts.map((post) => ({
      id: String(post._id),
      title: post.title,
      slug: post.slug,
      authorName: post.authorName || site.name,
      authorUserId: post.authorUserId ?? null,
      status: post.status,
      updatedAt: post.updatedAt.toISOString(),
    })),
  };
}

export async function getAdminWritingRequest(requestId: string) {
  await connectDB();
  const request = await WritingRequest.findById(requestId).lean<WritingRequestDocument>();
  return request ? serialize(request) : null;
}

export async function updateSubmittedWriting(requestId: string, draft: PostInput) {
  await connectDB();
  const request = await WritingRequest.findOneAndUpdate(
    { _id: requestId, active: true, status: "submitted" },
    { $set: { draft: { ...draft, status: "draft" } } },
    { new: true },
  ).lean<WritingRequestDocument>();
  if (!request) throw new Error("This submission is no longer awaiting review.");
  return serialize(request);
}

export async function actOnWritingRequest(
  requestId: string,
  action: "approve" | "decline" | "cancel" | "publish" | "ban",
) {
  await connectDB();
  const request = await WritingRequest.findById(requestId);
  if (!request) return null;

  if (action === "approve") {
    if (request.status !== "requested" || !request.active) throw new Error("This request is no longer awaiting approval.");
    if (await WritingBan.exists({ userId: request.userId })) throw new Error("This participant is banned.");
    request.status = "writing";
    request.approvedAt = new Date();
    await request.save();
    return { status: request.status };
  }
  if (action === "decline") {
    if (!request.active || !["requested", "submitted"].includes(request.status)) {
      throw new Error("This request can no longer be declined.");
    }
    request.status = "declined";
    request.active = false;
    request.resolvedAt = new Date();
    await request.save();
    return { status: request.status };
  }
  if (action === "cancel") {
    if (!request.active || !["requested", "writing", "submitted"].includes(request.status)) {
      throw new Error("This request can no longer be cancelled.");
    }
    request.status = "cancelled";
    request.active = false;
    request.resolvedAt = new Date();
    await request.save();
    return { status: request.status };
  }
  if (action === "ban") {
    await WritingBan.updateOne(
      { userId: request.userId },
      { $set: { name: request.name, email: request.email, bannedAt: new Date() } },
      { upsert: true },
    );
    await WritingRequest.updateMany(
      { userId: request.userId, active: true, status: { $in: ["requested", "writing", "submitted"] } },
      { $set: { active: false, status: "cancelled", resolvedAt: new Date() } },
    );
    return { status: "banned" };
  }

  if (request.status !== "submitted" || !request.active || !request.draft) {
    throw new Error("This submission is no longer awaiting publication.");
  }
  if (await WritingBan.exists({ userId: request.userId })) throw new Error("This participant is banned.");
  const existingPost = await Post.findOne({ writingRequestId: String(request._id) });
  if (existingPost && !existingPost.authorUserId) existingPost.authorUserId = request.userId;
  const published = existingPost
    ? (existingPost.status = "published", existingPost.publishedAt ??= new Date(), await existingPost.save(), existingPost)
    : await createPost({ ...request.draft, status: "published" }, String(request._id), request.userId);

  request.status = "published";
  request.active = false;
  request.postId = String(existingPost?._id ?? published.id);
  request.resolvedAt = new Date();
  await request.save();
  return { status: request.status, postId: request.postId };
}

export async function withdrawWritingRequest(userId: string) {
  await connectDB();
  const request = await WritingRequest.findOneAndUpdate(
    { userId, active: true, status: { $in: ["requested", "writing"] } },
    { $set: { active: false, status: "withdrawn", resolvedAt: new Date() } },
    { new: true },
  ).lean<WritingRequestDocument>();
  return request ? serialize(request) : null;
}

export async function unbanWritingParticipant(userId: string) {
  await connectDB();
  return (await WritingBan.deleteOne({ userId })).deletedCount > 0;
}

export function defaultWriterPost(name: string): PostInput {
  return {
    title: "",
    authorName: name && name.trim() ? name : site.name,
    excerpt: "",
    content: "",
    topic: "Engineering",
    tags: [],
    links: [],
    coverAlt: "",
    status: "draft",
  };
}

export type AdminWritingStatus = WritingRequestStatus;
