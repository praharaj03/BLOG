import { Schema, model, models } from "mongoose";

const adminOtpChallengeSchema = new Schema(
  {
    _id: { type: String },
    email: { type: String, required: true, lowercase: true },
    codeHash: { type: String, required: true },
    codeExpiresAt: { type: Date, required: true },
    consumedAt: { type: Date, default: null },
    expiresAt: { type: Date, required: true },
    attempts: { type: Number, default: 0 },
    sendCount: { type: Number, default: 0 },
    windowStartedAt: { type: Date, required: true },
    lastSentAt: { type: Date, required: true },
  },
  { versionKey: false },
);

adminOtpChallengeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const AdminOtpChallenge =
  models.AdminOtpChallenge || model("AdminOtpChallenge", adminOtpChallengeSchema);
