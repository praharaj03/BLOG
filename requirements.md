# Requirements: Blog Platform Feature Fixes

## Overview
This spec details the fixes and enhancements needed for the blog platform to support improved navigation, homepage layout, post viewing experience, topic management, and participant writing features.

---

## Feature 1: Navigation Menu

### Requirement 1.1: Menu Structure
The main navigation menu must contain the following options in order:
- **Home**: Link to homepage (`/`)
- **Topics**: Link to topics section (`/#topics`)
- **About**: Link to about page (`/about`)
- **Dashboard**: Admin-only, link to admin dashboard (`/admin`)
- **New post**: Admin-only, link to create new post (`/admin/posts/new`)
- **Writing queue**: Admin-only, link to writing requests (`/admin/requests`)
- **Portfolio**: External link to portfolio (in header)

### Requirement 1.2: Menu Display
- Menu should be properly rendered in the Navbar component
- Admin users see admin-specific options (Dashboard, New post, Writing queue)
- Non-admin users do not see admin options
- Mobile menu should reflect the same structure

---

## Feature 2: Homepage Layout

### Requirement 2.1: Featured Post
- Display 1 featured post at the top of the homepage
- Featured post should only appear when there are multiple posts available
- Featured post should be visually distinct from other posts

### Requirement 2.2: Post Listing
- Display up to 6 latest posts initially (after featured post if present)
- Posts should be displayed in a grid layout

### Requirement 2.3: Pagination/Show More
- Implement "Show more" button/pagination
- Clicking "Show more" reveals the next 6 latest posts
- If no more posts are available, hide the button
- Each batch should load the next 6 posts

---

## Feature 3: Post Reading Experience

### Requirement 3.1: Post Structure
- After the main post content, display sections in this order:
  1. **Reviews section**: Ratings and reviews from readers
  2. **Comments section**: User comments and discussion
  3. **Related posts section**: 3 similar posts based on topic/tags

### Requirement 3.2: Related Posts
- Show posts related to the current post by topic and tags
- Display 3 related posts in a grid
- Related posts should be positioned at the end of the article

---

## Feature 4: Topic Management

### Requirement 4.1: Topics Display
- Display all available topics on the homepage
- Each topic should be clickable
- When a topic is clicked, its posts should expand/appear below

### Requirement 4.2: Topic Collapse/Expand
- When a user clicks a topic, the posts for that topic should display
- When clicking a different topic, the current topic should collapse and the new topic should expand
- Only one topic can be expanded at a time
- The expansion/collapse should be smooth and animated

### Requirement 4.3: Topic Posts
- Display all posts for the selected topic
- Maintain pagination (6 posts per page with "Show more" option)

---

## Feature 5: Participant Writing - Draft Management

### Requirement 5.1: Draft Persistence
- Non-admin participants can save drafts while writing
- Drafts should be stored in the database
- If a participant closes the window mid-writing, the content should be automatically saved as a draft

### Requirement 5.2: Draft Limit
- Participants can have a maximum of 3 drafts at any time
- When attempting to create a 4th draft, show an error and prevent save
- Admin users (admin@example.com) are not subject to this limit

### Requirement 5.3: Draft Editing
- Participants can edit their existing drafts
- Allow resuming work on saved drafts

---

## Feature 6: Participant Writing - Author Name Management

### Requirement 6.1: Author Name Lock for Participants
- Non-admin participants cannot edit the "author name" field when writing
- Author name should be automatically populated from their profile information
- The author name field should be read-only for participants

### Requirement 6.2: Author Profile Setup
- When a participant signs in for the first time, they can set their name
- Once set, the name is used as the default author name for all their posts
- The participant's email profile image should be used (from Clerk)

### Requirement 6.3: Admin Override
- Admin users (abhisekpraharaj246@gmail.com) can edit participant author names
- This allows correction of names if needed
- Admin can modify author names through the admin dashboard

---

## Implementation Notes

### Tech Stack
- **Framework**: Next.js 15 with React 19
- **Authentication**: Clerk
- **Database**: MongoDB with Mongoose
- **Styling**: Tailwind CSS
- **Icons**: Lucide React

### Key Files Affected
- `app/layout.tsx`: Navigation structure
- `components/layout/Navbar.tsx`: Menu rendering
- `app/page.tsx`: Homepage layout
- `app/blog/[slug]/page.tsx`: Post structure with sections
- `app/request/write/page.tsx`: Participant writing
- `components/admin/PostEditor.tsx`: Author name field behavior
- `lib/writing.ts`: Draft management logic
- Database models: Post, WritingRequest

### Authentication Context
- Admin user email: `abhisekpraharaj246@gmail.com`
- Non-admin users are participants/contributors
- Use Clerk's authentication to determine user role

