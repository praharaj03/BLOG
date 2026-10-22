import { Schema, model, models } from "mongoose";

const reviewSchema = new Schema(
  {
    postId: { type: Schema.Types.ObjectId, ref: "Post", required: true, index: true },
    userId: { type: String, required: true },
    authorName: { type: String, required: true, maxlength: 120 },
    authorImage: { type: String, default: "" },
    rating: { type: Number, required: true, min: 1, max: 5 },
    body: { type: String, default: "", maxlength: 1000 },
  },
  { timestamps: true },
);

// One review per user per post. Re-submitting edits the existing review.
reviewSchema.index({ postId: 1, userId: 1 }, { unique: true });
reviewSchema.index({ postId: 1, createdAt: -1 });

export const Review = models.Review || model("Review", reviewSchema);
