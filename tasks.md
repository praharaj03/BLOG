# Tasks: Blog Platform Feature Fixes

## Implementation Order

### Task 1: Update Homepage Post Batch Size
**Description**: Change homepage to display 6 posts per batch instead of 5, and verify featured post logic works correctly.
**Files**:
- `app/page.tsx`: Change `limit: 5` to `limit: 6`
**Dependencies**: None
**Status**: not_started

### Task 2: Fix Navigation Menu
**Description**: Update Navbar to explicitly include all required menu items (Home, Topics, About, Dashboard, New post, Writing queue, Portfolio) with proper conditional rendering for admin users.
**Files**:
- `components/layout/Navbar.tsx`: Add/verify all menu items
- `components/layout/MobileMenu.tsx`: Ensure consistent menu structure
**Dependencies**: None
**Status**: not_started

### Task 3: Verify Post Reading Experience Order
**Description**: Verify that the individual blog post page displays sections in the correct order: Post Content → Reviews → Comments → Related Posts.
**Files**:
- `app/blog/[slug]/page.tsx`: Verify component order
**Dependencies**: None
**Status**: not_started

### Task 4: Implement Topic Collapse/Expand Feature
**Description**: Create a Topics section component where clicking a topic expands its posts and clicking another topic collapses the current one (only one expanded at a time).
**Files**:
- `components/blog/TopicsSection.tsx`: New component for topic management with collapse/expand state
- `app/page.tsx`: Integrate TopicsSection component
- CSS animations for smooth collapse/expand
**Dependencies**: None
**Status**: not_started

### Task 5: Add Auto-Save on Window Close for Drafts
**Description**: Implement automatic draft saving when participant closes the window or navigates away from the write page.
**Files**:
- `components/admin/PostEditor.tsx`: Add beforeunload event listener for auto-save
- `app/request/write/page.tsx`: Verify client-side setup
**Dependencies**: Task 1-3 (non-blocking, can run in parallel)
**Status**: not_started

### Task 6: Implement Draft Limit (Max 3)
**Description**: Enforce a maximum of 3 saved drafts per non-admin participant. Update WritingRequest schema to support multiple drafts and validation logic.
**Files**:
- `lib/data/mongodb/models/WritingRequest.ts`: Add savedDrafts array field
- `lib/writing.ts`: Update `saveWritingDraft` to enforce 3-draft limit for non-admin
- `components/admin/PostEditor.tsx`: Handle draft limit errors in UI
**Dependencies**: Task 5 (must have auto-save first)
**Status**: not_started

### Task 7: Make Author Name Read-Only for Participants
**Description**: Disable author name field for non-admin participants, allow admins to edit. Populate author name from user profile.
**Files**:
- `components/admin/PostEditor.tsx`: Add isAdmin prop, conditionally disable author name field
- `app/request/write/page.tsx`: Pass isAdmin flag and set author name read-only
- `lib/writing.ts`: Update `defaultWriterPost` to use participant name
**Dependencies**: Task 2-4 (non-blocking)
**Status**: not_started

### Task 8: Test All Features End-to-End
**Description**: Perform comprehensive testing of all implemented features including navigation, homepage layout, post viewing, topics, draft management, and author name handling.
**Files**: All affected files
**Dependencies**: Tasks 1-7
**Status**: not_started

---

## Task Summary
- **Total Tasks**: 8
- **Implementation Path**: Linear (each task builds on previous)
- **Estimated Complexity**: Medium (new component creation, schema updates, client-side state management)
- **Testing**: End-to-end verification required for draft and participant features

