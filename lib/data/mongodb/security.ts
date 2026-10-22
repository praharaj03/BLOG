import { connectDB } from "./db";
import { AdminOtpChallenge } from "./models/AdminOtpChallenge";

export type AdminOtpIssueResult = "sent" | "cooldown" | "rate_limited";

/** Atomically enforce per-admin resend limits and replace the current code. */
export async function issueAdminOtp(
  userId: string,
  email: string,
  codeHash: string,
  codeExpiresAt: Date,
  now = new Date(),
): Promise<AdminOtpIssueResult> {
  await connectDB();
  const hourAgo = new Date(now.getTime() - 60 * 60 * 1000);
  const minuteAgo = new Date(now.getTime() - 60 * 1000);
  const challenge = await AdminOtpChallenge.findOneAndUpdate(
    { _id: userId },
    [
      {
        $set: {
          __windowReset: {
            $or: [
              { $eq: [{ $ifNull: ["$windowStartedAt", null] }, null] },
              { $lte: ["$windowStartedAt", hourAgo] },
            ],
          },
          __cooldown: { $gt: ["$lastSentAt", minuteAgo] },
        },
      },
      {
        $set: {
          __rateLimited: {
            $and: [
              { $not: ["$__windowReset"] },
              { $gte: [{ $ifNull: ["$sendCount", 0] }, 5] },
            ],
          },
          __allowed: {
            $and: [
              { $not: ["$__cooldown"] },
              {
                $or: [
                  "$__windowReset",
                  { $lt: [{ $ifNull: ["$sendCount", 0] }, 5] },
                ],
              },
            ],
          },
        },
      },
      {
        $set: {
          email: { $cond: ["$__allowed", email, "$email"] },
          codeHash: { $cond: ["$__allowed", codeHash, "$codeHash"] },
          codeExpiresAt: { $cond: ["$__allowed", codeExpiresAt, "$codeExpiresAt"] },
          consumedAt: { $cond: ["$__allowed", null, "$consumedAt"] },
          expiresAt: { $cond: ["$__allowed", { $add: [now, 60 * 60 * 1000] }, "$expiresAt"] },
          attempts: { $cond: ["$__allowed", 0, { $ifNull: ["$attempts", 0] }] },
          windowStartedAt: {
            $cond: ["$__allowed", { $cond: ["$__windowReset", now, "$windowStartedAt"] }, "$windowStartedAt"],
          },
          sendCount: {
            $cond: [
              "$__allowed",
              { $cond: ["$__windowReset", 1, { $add: [{ $ifNull: ["$sendCount", 0] }, 1] }] },
              { $ifNull: ["$sendCount", 0] },
            ],
          },
          lastSentAt: { $cond: ["$__allowed", now, "$lastSentAt"] },
          __sendAllowed: "$__allowed",
          __sendCooldown: "$__cooldown",
          __sendRateLimited: "$__rateLimited",
        },
      },
      { $unset: ["__windowReset", "__cooldown", "__rateLimited", "__allowed"] },
    ],
    { upsert: true, new: true },
  ).lean<{ __sendAllowed?: boolean; __sendCooldown?: boolean; __sendRateLimited?: boolean }>();

  if (challenge?.__sendAllowed) return "sent";
  if (challenge?.__sendCooldown) return "cooldown";
  return "rate_limited";
}

/** Verify once, atomically consume a correct code, and cap incorrect guesses. */
export async function consumeAdminOtp(
  userId: string,
  codeHash: string,
  now = new Date(),
): Promise<boolean> {
  await connectDB();
  const challenge = await AdminOtpChallenge.findOneAndUpdate({
    _id: userId,
    codeHash,
    codeExpiresAt: { $gt: now },
    attempts: { $lt: 5 },
    consumedAt: null,
  }, {
    $set: { codeHash: "", codeExpiresAt: now, consumedAt: now },
  }, { new: false }).lean();
  if (challenge) return true;

  await AdminOtpChallenge.updateOne(
    { _id: userId, codeExpiresAt: { $gt: now }, attempts: { $lt: 5 } },
    { $inc: { attempts: 1 } },
  );
  return false;
}
