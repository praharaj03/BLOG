import { Schema, model, models, type Model, type Types } from "mongoose";
import type { PostInput } from "@/lib/validators";

export type WritingRequestStatus =
  | "requested"
  | "writing"
  | "submitted"
  | "published"
  | "declined"
  | "withdrawn"
  | "cancelled";

export interface WritingRequestAttrs {
  userId: string;
  name: string;
  email: string;
  status: WritingRequestStatus;
  active: boolean;
  draft: PostInput | null;
  drafts: { id: string; post: PostInput; updatedAt: Date; revision?: number }[];
  legacyDraftRevision?: number;
  submittedDraftId?: string | null;
  postId: string | null;
  participantComment: string | null;
  requestedAt: Date;
  approvedAt: Date | null;
  submittedAt: Date | null;
  resolvedAt: Date | null;
}

const writingRequestSchema = new Schema(
  {
    userId: { type: String, required: true },
    name: { type: String, required: true, maxlength: 120 },
    email: { type: String, required: true, maxlength: 320 },
    status: {
      type: String,
      enum: ["requested", "writing", "submitted", "published", "declined", "withdrawn", "cancelled"],
      required: true,
      default: "requested",
      index: true,
    },
    active: { type: Boolean, required: true, default: true },
    draft: { type: Schema.Types.Mixed, default: null },
    drafts: {
      type: [{
        id: { type: String, required: true },
        post: { type: Schema.Types.Mixed, required: true },
        updatedAt: { type: Date, required: true, default: Date.now },
        revision: { type: Number, default: 0 },
      }],
      default: [],
    },
    postId: { type: String, default: null },
    legacyDraftRevision: { type: Number, default: 0 },
    submittedDraftId: { type: String, default: null },
    participantComment: { type: String, default: null, maxlength: 1000 },
    requestedAt: { type: Date, required: true, default: Date.now },
    approvedAt: { type: Date, default: null },
    submittedAt: { type: Date, default: null },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

writingRequestSchema.index(
  { userId: 1 },
  { unique: true, partialFilterExpression: { active: true } },
);
writingRequestSchema.index({ status: 1, requestedAt: 1 });
writingRequestSchema.index({ status: 1, submittedAt: 1 });

export const WritingRequest =
  (models.WritingRequest as Model<WritingRequestAttrs>) ||
  model<WritingRequestAttrs>("WritingRequest", writingRequestSchema);

export interface WritingBanAttrs {
  userId: string;
  name: string;
  email: string;
  bannedAt: Date;
}

const writingBanSchema = new Schema(
  {
    userId: { type: String, required: true, unique: true },
    name: { type: String, required: true, maxlength: 120 },
    email: { type: String, required: true, maxlength: 320 },
    bannedAt: { type: Date, required: true, default: Date.now },
  },
  { timestamps: true },
);

export const WritingBan =
  (models.WritingBan as Model<WritingBanAttrs>) ||
  model<WritingBanAttrs>("WritingBan", writingBanSchema);

export type WritingRequestDocument = WritingRequestAttrs & {
  _id: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
};
