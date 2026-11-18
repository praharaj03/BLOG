import { Schema, model, models, type Model } from "mongoose";

type MediaUploadAttrs = { fileId: string; userId: string };
const schema = new Schema({
  fileId: { type: String, required: true, unique: true },
  userId: { type: String, required: true, index: true },
}, { timestamps: true });

export const MediaUpload = (models.MediaUpload as Model<MediaUploadAttrs>) || model<MediaUploadAttrs>("MediaUpload", schema);
