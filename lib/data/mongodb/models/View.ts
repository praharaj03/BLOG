import { Schema, model, models } from "mongoose";

// One document per post per UTC day. Powers the "views over time" chart
// without storing a row per visit.
const viewSchema = new Schema({
  postId: { type: Schema.Types.ObjectId, ref: "Post", required: true },
  day: { type: String, required: true }, // YYYY-MM-DD
  count: { type: Number, default: 0 },
});

viewSchema.index({ postId: 1, day: 1 }, { unique: true });
viewSchema.index({ day: 1 });

export const View = models.View || model("View", viewSchema);
