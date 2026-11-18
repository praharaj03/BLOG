import type { WritingRequestAttrs } from "./data/mongodb/models/WritingRequest";

/** Carry unused drafts forward without modifying the archived request. */
export function remainingWritingDrafts(request: WritingRequestAttrs) {
  return (request.drafts ?? []).filter((entry) => {
    if (request.submittedDraftId) return entry.id !== request.submittedDraftId;
    // Requests made before submittedDraftId was introduced retain the submitted copy.
    return !request.draft || entry.post.title !== request.draft.title || entry.post.content !== request.draft.content;
  });
}
