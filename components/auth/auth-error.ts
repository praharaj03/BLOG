import { isClerkAPIResponseError } from "@clerk/nextjs/errors";

export function authError(error: unknown) {
  if (isClerkAPIResponseError(error)) {
    return error.errors[0]?.longMessage || error.errors[0]?.message || "Unable to complete this request. Please try again.";
  }
  return error instanceof Error ? error.message : "Unable to connect. Please try again.";
}
