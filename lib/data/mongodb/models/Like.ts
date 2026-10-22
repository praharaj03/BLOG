import { Schema, Types, model, models } from "mongoose";

const likeSchema = new Schema(
  {
    postId: { type: Schema.Types.ObjectId, ref: "Post", required: true },
    userId: { type: String, required: true },
  },
  { timestamps: true },
);

// One like per user per post, enforced by the database.
likeSchema.index({ postId: 1, userId: 1 }, { unique: true });

export const Like = models.Like || model("Like", likeSchema);
export type LikeLean = { postId: Types.ObjectId; userId: string };
