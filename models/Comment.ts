import { Schema, model, models } from "mongoose";

const commentSchema = new Schema(
  {
    postId: { type: Schema.Types.ObjectId, ref: "Post", required: true },
    parentId: { type: Schema.Types.ObjectId, ref: "Comment", default: null },
    userId: { type: String, required: true },
    authorName: { type: String, required: true, maxlength: 120 },
    authorImage: { type: String, default: "" },
    body: { type: String, required: true, maxlength: 1000 },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true },
);

commentSchema.index({ postId: 1, createdAt: 1 });

export const Comment = models.Comment || model("Comment", commentSchema);
