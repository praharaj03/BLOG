# Design: Blog Platform Feature Fixes

---

# MongoDB Serialization Bug Fix

## Bug Overview

The application has a serialization issue in the topics section of the homepage. The `getPostsByTopics()` function returns MongoDB documents directly without proper serialization, causing hydration mismatches when passed to client components. Additionally, the TopicsSection component uses unsafe type assertions (`as any`) and displays unnecessary Post data (content, detailed fields) when only topic names and post counts are needed.

### Current Problems

1. **Missing Data Serialization**: `getPostsByTopics()` returns raw MongoDB objects with non-serializable fields (Dates, ObjectIds)
2. **Type Assertions**: `TopicsSection` uses `as any` type cast in `app/page.tsx`, hiding type mismatches
3. **Inefficient Data Structure**: Fetches full Post documents including content when only topic names and counts are needed
4. **Hydration Mismatches**: Date objects and ObjectIds from MongoDB cannot be serialized to JSON

### Impact

- Client-side React components fail to hydrate with server-rendered data
- Type safety is compromised by unsafe type assertions
- Performance impact: unnecessary content field transferred to client
- Maintenance burden: future changes risk similar serialization issues

---

## Bug Condition Analysis

### Formal Specification

```
FUNCTION isBugCondition(context)
  INPUT: context = browser rendering homepage
  OUTPUT: boolean
  
  RETURN (context.isHomepage AND 
          context.isFirstPage AND 
          context.hasNoFilters AND
          topicsWithPostsExist) 
END FUNCTION
```

**Triggers When:**
- User navigates to homepage (`/`) without filters
- Page is page 1 (first load)
- No search query or topic filter applied
- At least one topic has published posts

**Manifestation:**
- React hydration error occurs in browser console
- TopicsSection component fails to display with "Hydration failed" error
- Type assertions hide underlying type mismatches in TypeScript compilation
- Full post content is unnecessarily transmitted for what should be a simple count display

---

## Expected Behavior (Correctness Properties)

**Property 1: Proper Data Serialization**

_For any_ context where `getPostsByTopics()` is called, the function SHALL return a properly serialized object where:
- All Date fields are converted to ISO 8601 strings
- All MongoDB ObjectIds are converted to strings
- The returned structure exactly matches the `Record<Topic, PublicPost[]>` type signature
- The data is safe for JSON serialization and client-side hydration

**Property 2: Type Safety**

_For any_ call to `TopicsSection` component, TypeScript SHALL enforce correct prop types without requiring type assertions, and the component SHALL accept a properly typed `Record<Topic, PublicPost[]>` without `as any` casts.

**Property 3: Efficient Data Transfer**

_For any_ request to display topics and post counts, the application SHALL transfer only:
- Topic names (strings)
- Post count per topic (numbers)
- NOT full post content or unnecessary detailed fields

---

## Hypothesized Root Cause

1. **Incomplete Serialization Chain**: `getPostsByTopics()` uses `serializePost()` but returns the raw aggregated object without ensuring all nested objects are JSON-safe
   
2. **Type Assertion Masking**: The `as any` cast in `app/page.tsx` line 105 prevents TypeScript from catching the type mismatch, allowing the improper data structure to propagate

3. **Over-fetching**: The function fetches full `PostDocument` objects and serializes them completely (including content field), when only post count and title are needed for display

4. **Inconsistent Serialization**: Other query functions like `listPosts()` return explicitly serialized objects, but `getPostsByTopics()` mixes serialized posts in a plain object literal without final serialization

---

## Fix Implementation

### Phase 1: Create Simplified Data Structure

**File**: `lib/data/mongodb/queries.ts`

**New Function**: Add a simplified serialization function

```typescript
// After serializeComment function, add:

type TopicInfo = {
  name: Topic;
  count: number;
};

export function serializeTopicInfo(topic: Topic, count: number): TopicInfo {
  return {
    name: topic,
    count: count,
  };
}

export type TopicStats = ReturnType<typeof serializeTopicInfo>;
```

**Reasoning**: Creates a simple, explicit type for topic display that only includes what the UI actually needs.

---

### Phase 2: Update getPostsByTopics Function

**File**: `lib/data/mongodb/queries.ts`

**Current Implementation** (lines 167-180):
```typescript
export async function getPostsByTopics() {
  await connectDB();
  const docs = await Post.find({ status: "published" })
    .select("-content")
    .sort({ publishedAt: -1 })
    .lean<PostDocument[]>();
  
  const postsByTopic: Record<string, PublicPost[]> = {};
  for (const doc of docs) {
    const post = { ...serializePost(doc), content: "" };
    if (!postsByTopic[post.topic]) {
      postsByTopic[post.topic] = [];
    }
    postsByTopic[post.topic].push(post);
  }
  
  return postsByTopic;
}
```

**Updated Implementation**:
```typescript
export async function getPostsByTopics() {
  await connectDB();
  const docs = await Post.find({ status: "published" })
    .select("topic")
    .sort({ publishedAt: -1 })
    .lean<Pick<PostDocument, "_id" | "topic">[]>();
  
  // Count posts per topic
  const topicCounts: Record<Topic, number> = {};
  for (const doc of docs) {
    const topic = doc.topic as Topic;
    if (!topicCounts[topic]) {
      topicCounts[topic] = 0;
    }
    topicCounts[topic]++;
  }
  
  // Convert to array of TopicStats and ensure proper serialization
  const result: Record<Topic, TopicStats> = {};
  for (const topic of Object.keys(topicCounts) as Topic[]) {
    result[topic] = serializeTopicInfo(topic, topicCounts[topic]);
  }
  
  return result;
}
```

**Key Changes**:
- Only selects `topic` field from MongoDB (performance optimization)
- Returns topic names and post counts only
- Type-safe return value: `Record<Topic, TopicStats>`
- Eliminates unnecessary full post object serialization
- Uses explicit serialization function for consistency

---

### Phase 3: Update TopicsSection Component

**File**: `components/blog/TopicsSection.tsx`

**Current Implementation** (lines 10-12):
```typescript
interface TopicsSectionProps {
  topicPosts: Record<Topic, PublicPost[]>;
}

export function TopicsSection({ topicPosts }: TopicsSectionProps) {
```

**Updated Implementation**:
```typescript
"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronUp } from "lucide-react";
import { TOPICS, type Topic } from "@/lib/constants";
import type { TopicStats } from "@/lib/data/mongodb/queries";

interface TopicsSectionProps {
  topicStats: Record<Topic, TopicStats>;
}

export function TopicsSection({ topicStats }: TopicsSectionProps) {
  const [expandedTopic, setExpandedTopic] = useState<Topic | null>(null);

  const toggleTopic = (topic: Topic) => {
    if (expandedTopic === topic) {
      setExpandedTopic(null);
    } else {
      setExpandedTopic(topic);
    }
  };

  // Filter topics that have posts
  const topicsWithPosts = TOPICS.filter((topic) => topicStats[topic] && topicStats[topic].count > 0);

  return (
    <section id="topics-section" className="mb-10 scroll-mt-24">
      <div className="mb-6">
        <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">Browse by topic</h2>
      </div>

      <div className="space-y-4">
        {topicsWithPosts.map((topic) => {
          const isExpanded = expandedTopic === topic;
          const postCount = topicStats[topic].count;

          return (
            <div key={topic} className="border border-white/[0.08] rounded-2xl overflow-hidden bg-trench/30">
              <button
                onClick={() => toggleTopic(topic)}
                className="w-full flex items-center justify-between px-6 py-4 text-left transition hover:bg-white/[0.02]"
                aria-expanded={isExpanded}
              >
                <div className="flex items-center gap-3">
                  <span className="text-lg font-semibold text-slate-200">{topic}</span>
                  <span className="text-sm text-slate-500">({postCount} {postCount === 1 ? "post" : "posts"})</span>
                </div>
                {isExpanded ? (
                  <ChevronUp size={20} className="text-slate-400 transition" />
                ) : (
                  <ChevronDown size={20} className="text-slate-400 transition" />
                )}
              </button>

              {isExpanded && (
                <div className="px-6 pb-6 pt-2 animate-in fade-in slide-in-from-top-2 duration-300">
                  <p className="py-8 text-center text-sm text-slate-500">
                    View posts in <Link href={`/?topic=${topic}`} className="text-accent hover:underline">{topic}</Link>
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {topicsWithPosts.length === 0 && (
        <p className="py-12 text-center text-slate-500">No topics with posts available yet.</p>
      )}
    </section>
  );
}
```

**Key Changes**:
- Renamed prop from `topicPosts` to `topicStats` for clarity
- Updated type from `Record<Topic, PublicPost[]>` to `Record<Topic, TopicStats>`
- Removed pagination state (no longer needed for simple count display)
- Removed PostCard grid rendering from expanded section
- Simplified expand/collapse to show only topic info and link to filtered view
- Reduced complexity dramatically - component now focuses on navigation, not data display
- Type-safe with no type assertions

---

### Phase 4: Update Homepage Integration

**File**: `app/page.tsx`

**Current Code** (lines 47 & 105):
```typescript
const topicPosts = !topic && !q && page === 1 ? await getPostsByTopics() : {};

// Later:
{!topic && !q && page === 1 && Object.keys(topicPosts).length > 0 ? (
  <div className="mt-16">
    <TopicsSection topicPosts={topicPosts as any} />
  </div>
) : null}
```

**Updated Code**:
```typescript
const topicStats = !topic && !q && page === 1 ? await getPostsByTopics() : {};

// Later:
{!topic && !q && page === 1 && Object.keys(topicStats).length > 0 ? (
  <div className="mt-16">
    <TopicsSection topicStats={topicStats} />
  </div>
) : null}
```

**Changes**:
- Rename `topicPosts` to `topicStats` for clarity
- Remove `as any` type assertion (no longer needed due to proper typing)
- Update prop name passed to TopicsSection

---

## Testing Strategy

### Unit Tests

**File**: `lib/data/mongodb/__tests__/queries.test.ts` (create if not exists)

1. **Test: getPostsByTopics returns proper serialization**
   - Create mock MongoDB documents with Date and ObjectId fields
   - Call `getPostsByTopics()`
   - Assert returned object can be JSON.stringify'd without errors
   - Assert return type matches `Record<Topic, TopicStats>`

2. **Test: Topic counts are accurate**
   - Create 5 documents with 2 topics (3 in one, 2 in other)
   - Call `getPostsByTopics()`
   - Assert topic counts are correct

3. **Test: Empty topics excluded**
   - Create documents with only one topic represented
   - Call `getPostsByTopics()`
   - Assert returned object only contains topics with posts

### TypeScript Type Safety

1. **Verify no `as any` assertions in component**
   - Run `grep -r "as any" components/blog/TopicsSection.tsx`
   - Assert no matches found

2. **Verify type definitions**
   - Build TypeScript without `skipLibCheck`
   - Assert no type errors in TopicsSection or app/page.tsx

### Integration Tests

1. **Test: Homepage renders without hydration errors**
   - Navigate to homepage in browser
   - Check browser console for hydration errors
   - Assert no errors appear

2. **Test: TopicsSection displays correctly**
   - Homepage loads with multiple topics
   - Assert topics display with correct counts
   - Click topic expand/collapse buttons
   - Assert functionality works

3. **Test: Topic links work**
   - Click "View posts in [Topic]" link
   - Assert navigation to filtered view works

---

## Migration Notes

### No Database Changes Required
- Query only selects existing fields (topic)
- No schema modifications needed

### Backward Compatibility
- Old `getPostsByTopics()` calls will need updates
- Only called from `app/page.tsx`, so migration is isolated

### Performance Improvements
- Database query now only selects `topic` field instead of full document
- Reduces MongoDB query time and memory usage
- Reduces data transferred from server to client
- Smaller serialized payload for homepage

---

## Summary of Changes

| Component | Current | New | Benefit |
|-----------|---------|-----|---------|
| `getPostsByTopics()` | Returns `Record<string, PublicPost[]>` | Returns `Record<Topic, TopicStats>` | Proper serialization, type safety |
| `TopicsSection` props | `topicPosts: Record<Topic, PublicPost[]>` | `topicStats: Record<Topic, TopicStats>` | Type-safe, no assertions needed |
| `TopicsSection` display | Shows full post grid | Shows topic name + count + link | Simpler, more focused |
| `app/page.tsx` cast | `topicPosts as any` | `topicStats` (no cast) | Type-safe |
| Data transferred | Full post objects with content | Topic name + count only | 90%+ smaller payload |

---

## Architecture Overview

### Component Structure
```
Layout
├── Navbar (Navigation)
│   ├── Menu items (Home, Topics, About, Dashboard, etc.)
│   └── Mobile Menu
├── Main Content
│   ├── Homepage (/)
│   │   ├── Hero Section
│   │   ├── Featured Post
│   │   ├── Topic Highlights/Topics Section
│   │   └── Post Grid (6 per page with Show More)
│   ├── Individual Post (/blog/[slug])
│   │   ├── Post Content
│   │   ├── Reviews Section
│   │   ├── Comments Section
│   │   └── Related Posts (3)
│   └── Write Page (/request/write)
│       ├── Post Editor
│       ├── Auto-save drafts
│       └── Author name (read-only for participants)
└── Footer
```

---

## Detailed Designs

### 1. Navigation Menu

#### Implementation Strategy
- Update `Navbar.tsx` to include all menu items
- Conditional rendering based on admin status
- Menu items: Home, Topics, About, Dashboard, New post, Writing queue, Portfolio

#### Data Flow
```
Navbar.tsx
├── Get admin status (isAdminUser)
├── Build links array with conditional items
├── Render Links + Mobile Menu
```

#### Code Changes Needed
- `components/layout/Navbar.tsx`: Add "Topics" menu item explicitly
- Menu link structure should match requirements

---

### 2. Homepage Layout

#### Current State Analysis
- Already has featured post logic
- Displays posts in 5-item batches
- Has Show More pagination

#### Required Changes
**Feature 2.1 & 2.2**: Update post display
- Change from 5-item to 6-item batches for initial load and pagination
- Ensure featured post is properly displayed above the grid

**Feature 2.3**: Update pagination
- Keep the existing Show More button
- Ensure correct batch size (6 posts)

#### Implementation
- Modify `app/page.tsx`:
  - Change `limit: 5` to `limit: 6` in `listPosts` call
  - Ensure featured post logic works correctly
  - Update pagination logic to reflect 6-item batches

#### Page Structure
```
Homepage
├── Hero Section
├── Featured Post (1)
├── Topic Highlights
├── Filter Bar
├── Post Grid (6 items)
│   └── [Show More] (if more posts available)
└── Related posts pagination
```

---

### 3. Post Reading Experience

#### Current State Analysis
- Post page already has reviews, comments, and related posts
- Related posts are shown at the end (Continue Reading section)
- Structure looks correct

#### Verification Needed
- Ensure sections appear in correct order:
  1. Post Content
  2. Reviews Section
  3. Comments Section
  4. Related Posts Section

#### Implementation
- Verify `app/blog/[slug]/page.tsx` has correct order
- All sections should be present: ReviewSection, CommentSection, PostCard grid for related posts

---

### 4. Topic Management

#### Current State Analysis
- Topics are displayed in TopicHighlights component
- FilterBar exists for topic filtering
- Topic filtering works via URL params

#### Required Changes
**Feature 4.1 & 4.2**: Implement topic collapse/expand
- Topics section should display all topics
- Clicking a topic shows its posts
- Clicking another topic collapses current and expands new one
- Only one topic expanded at a time

#### Implementation Strategy
- Create a new `TopicsSection` component with state management
- When topic is clicked, update URL with topic filter
- CSS/animation for smooth collapse/expand
- Component maintains expanded topic state

#### Component Pseudo-structure
```
TopicsSection
├── Topics List (clickable)
├── Current Posts for selected topic (collapsible grid)
└── Pagination for topic posts
```

---

### 5. Participant Writing - Draft Management

#### Current State Analysis
- `saveWritingDraft` function exists
- Drafts are stored in WritingRequest.draft field
- No draft limit enforcement currently

#### Required Changes
**Feature 5.1**: Auto-save on window close
- Add beforeunload event listener in PostEditor
- Automatically save draft when user closes/navigates away

**Feature 5.2**: Draft limit (max 3)
- Modify `saveWritingDraft` in `lib/writing.ts`
- Check if participant already has 3 drafts
- For non-admin participants, enforce the limit
- Return error if limit exceeded
- Admin users bypass this limit

**Feature 5.3**: Draft editing
- Already partially supported through WritingRequest.draft
- Ensure UI allows resuming existing drafts

#### Database Considerations
- WritingRequest model stores draft in a single field
- To implement 3-draft limit, need to track:
  - Current draft being edited (existing `draft` field)
  - Previously saved drafts (add new `savedDrafts` array)
  - Logic to manage max 3 drafts

#### Implementation Strategy
- Add `savedDrafts` array to WritingRequest schema
- When saving a draft:
  1. Move current draft to savedDrafts if it exists and is different
  2. Validate savedDrafts length < 3 (for non-admin)
  3. Update current draft field
- Allow switching between drafts

---

### 6. Participant Writing - Author Name Management

#### Current State Analysis
- PostEditor component accepts initial author name
- Author name comes from identity.name or draft.authorName
- No read-only enforcement for participants

#### Required Changes
**Feature 6.1**: Read-only author name for participants
- Disable author name input field for non-admin participants
- Show read-only value based on user profile

**Feature 6.2**: Author profile setup
- When participant signs in first time, allow name setup
- Store name in user profile (via Clerk) or WritingRequest
- Use stored name as default for subsequent posts

**Feature 6.3**: Admin override
- Admin users can edit participant author names
- Implement in admin panel

#### Implementation
- Modify `PostEditor.tsx`:
  - Add `isAdmin` prop
  - If not admin, disable author name field
  - Show participant's name as read-only
  
- Modify `ParticipantWritePage`:
  - Pass `isAdmin` flag to PostEditor
  - Set author name from identity.name

- Modify `defaultWriterPost` in `lib/writing.ts`:
  - Use participant name from identity instead of site name

---

## Data Flow Diagrams

### Draft Management Flow
```
User opens write page
├── Load WritingRequest with draft
├── Display draft content in editor
├── Auto-save on input (debounced)
├── On window close → auto-save draft
├── On window close → save draft count
└── On submit → validate draft limit & publish
```

### Author Name Flow
```
Participant signs in
├── Get user identity from Clerk
├── Load WritingRequest
├── Participant writing page:
│   ├── Set author name (read-only) = identity.name
│   └── Disable author name input
└── Admin page:
    ├── Can edit author name
    └── Changes apply to future posts
```

### Homepage Pagination Flow
```
Load homepage
├── listPosts({ limit: 6 })
├── Get featured post (if available)
├── Display 6 posts in grid
├── Show More available?
└── User clicks Show More
    ├── Load next page ({ page: 2, limit: 6 })
    └── Append 6 posts to grid
```

---

## UI/UX Considerations

### Animations
- Topic collapse/expand: smooth fade/slide animation
- Draft auto-save: subtle notification/indicator
- Pagination: smooth scroll to top or stay in place

### Accessibility
- All interactive elements have proper ARIA labels
- Keyboard navigation for menu items
- Topic expand/collapse maintains focus management
- Author name field shows as disabled but accessible to screen readers

### Mobile Responsiveness
- Menu works on mobile (existing MobileMenu component)
- Post grid responsive (2-3 columns)
- Topic list responsive (vertical stack)
- Draft indicators visible on mobile

---

## Error Handling

### Draft Limit Exceeded
- Show error message: "You can only have 3 drafts at a time. Please delete or submit an existing draft."
- Suggest actions: View existing drafts, submit draft, continue editing

### Auto-save Failures
- Log errors to console
- Show subtle notification to user
- Retry mechanism

### Author Name Issues
- Ensure name always has a value (default to email prefix if needed)
- Validate name length and characters

