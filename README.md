# Praharaj Blog

A responsive Next.js 15 blog for publishing articles across many topics. It includes an admin editor, topic and text filters, sorting, cover images, shareable post links, comments, likes, reviews, related posts, and SEO metadata. The UI is built with React 19, Tailwind CSS, Lucide icons, and Clerk authentication. MongoDB is the current persistence provider; the provider boundary is designed to allow a later SQL or Supabase adapter.

## Contents

- [Requirements and local setup](#requirements-and-local-setup)
- [Environment variables](#environment-variables)
- [How to use the site](#how-to-use-the-site)
- [Request and publishing workflows](#request-and-publishing-workflows)
- [Database and provider changes](#database-and-provider-changes)
- [Project files](#project-files)
- [SEO, accessibility, and media](#seo-accessibility-and-media)
- [Commands and deployment](#commands-and-deployment)

## Requirements and local setup

- Node.js compatible with the installed Next.js version
- npm
- A MongoDB database
- A Clerk application for sign-in and sign-up
- A Google Cloud service account and Drive folder if using uploaded cover images

```bash
npm install
```

Create `.env.local` in the project root, fill in the variables below, then run:

```bash
npm run dev
```

Open `http://localhost:3000`. To enter `/admin`, sign in with Clerk using the account whose primary, verified email matches `ADMIN_EMAIL`.

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Yes for authentication | Clerk's public key, used by the Clerk Next.js SDK. |
| `CLERK_SECRET_KEY` | Yes for authentication | Clerk's server-side secret. Keep private. |
| `ADMIN_EMAIL` | Yes for admin access | The primary verified Clerk email allowed to administer the blog. |
| `MONGODB_URI` | Yes with MongoDB | MongoDB connection string. Keep private. |
| `DATA_PROVIDER` | Optional | Registered provider name. Currently only `mongodb` is registered; defaults to `mongodb`. |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | Needed for Drive uploads | Service account email used by the Drive API. |
| `GOOGLE_PRIVATE_KEY` | Needed for Drive uploads | Service account PEM key. In hosting settings, represent newlines as `\\n`; the app converts them to newlines. Keep private. |
| `GOOGLE_DRIVE_FOLDER_ID` | Needed for Drive uploads | Destination folder ID. The service account must be allowed to add files to the folder (Shared Drive access may be needed). |
| `NEXT_PUBLIC_SITE_URL` | Recommended | Canonical public origin, e.g. `https://example.com`; used for metadata, canonical URLs, sitemap, robots, and share links. |

Never commit `.env.local`, service account credentials, or production secrets. The app can use an externally hosted cover image URL instead of Drive; uploaded covers use the Drive variables.

## How to use the site

### Readers

- Browse recent posts from the homepage, search by title, excerpt, or tags, filter by topic, and sort by latest, most viewed, most liked, or top rated.
- The first unfiltered/latest homepage shows one featured article when multiple posts exist, followed by up to six latest posts. **Show more** appends the next six posts and disappears at the end. Topic accordions expand one at a time and reveal six posts at a time using the existing card design.
- Open `/blog/<slug>` to read an article. Article pages include the cover, metadata, share control, adjustable reading zoom, and related posts. Author links added in the editor are displayed at the end of the article (up to ten).
- Sharing copies a dedicated URL for the post. Anyone with the URL can read a published post. Like, comment, and review actions require a signed-in reader.
- Visit `/about`, `/privacy`, and `/guidelines` for site information and policies.

### Administrator

1. Sign in through the site with the Clerk account whose primary, verified email is `ADMIN_EMAIL`.
2. Open `/admin`; admin access is granted when that verified primary email matches `ADMIN_EMAIL`.
3. Choose a new post or edit an existing one in `/admin`.
4. Add a title, summary, body, topic, optional comma-separated tags, and optional cover image. Cover images may be supplied as an HTTP(S) URL or uploaded from the device to Google Drive. Add up to ten labelled HTTP(S) links to appear at the end of the post.
5. Use the editor's write/preview tabs and **Preview full post** control to review the work. The editor warns before leaving with unsaved edits.
6. Choose **Save as draft** or **Publish**. Public listing, post pages, sitemap entries, and SEO metadata use published posts; drafts remain for admin editing.
7. Edit or delete posts from the admin dashboard. Every admin page and write API checks the server-verified Clerk identity; hiding admin controls in the UI is not the security boundary.

## Request and publishing workflows

```text
Browser page / client component
  |
  +-- public reads -------> lib/queries.ts ------+
  +-- post writes --------> lib/posts.ts --------+--> lib/data/index.ts
  +-- engagement ---------> lib/engagement.ts ----+        |
                                                           +--> MongoDB / Mongoose
```

- Server-rendered pages use the same service facade as API routes. Keep Mongo query syntax and Mongoose documents inside the Mongo adapter.
- Admin create/update/delete APIs validate input and require `getAdminContext()`.
- Admin login uses Clerk authentication and grants access when the signed-in account's verified primary email matches `ADMIN_EMAIL`.
- Reader comments, likes, and reviews use Clerk identity. Guests can read public posts but cannot submit engagement actions.
- Post counters are maintained by engagement services for sorting and display. The adapter owns persistence details and returns plain application values.
- Post media is stored in Google Drive; only the Drive file ID is persisted for uploaded covers. `/api/media/[fileId]` streams the file through the server.
- `app/sitemap.ts` obtains published post URLs from the selected data provider. `app/robots.ts` publishes the sitemap location and excludes admin/API/auth routes.

## Database and provider changes

### Current structure

- `lib/data/index.ts` defines the app-facing `DataProvider` shape, registers providers, and selects `DATA_PROVIDER` (default: `mongodb`).
- `lib/data/mongodb/` is the MongoDB adapter. It contains connection setup, Mongoose models, query operations, post mutations, social operations, and engagement counters.
- `lib/queries.ts`, `lib/posts.ts`, and `lib/engagement.ts` are stable service facades used by the app. Keep imports from pages and API routes pointed at these facades (or the provider facade for sitemap reads), not at adapter internals.
- The adapter contract is inferred from the Mongo adapter, so implementing an adapter means supplying the same operation names and compatible input/output types.

### Add a SQL or Supabase adapter

1. Create a provider folder, for example `lib/data/supabase/` or `lib/data/sql/`. Put provider-specific clients, mappings, and query code there.
2. Implement every operation currently assigned to the `mongodb` object in `lib/data/index.ts`. Return plain app-facing values, not provider-specific records or query builders.
3. Preserve app behavior: public listing includes published posts only; search, topic, sorting, and pagination are honored; comments allow one reply level; a reader has one like and one review per post; writes enforce ownership/admin rules; and engagement counters stay current.
4. Register the adapter in the `providers` map in `lib/data/index.ts` under a stable key such as `supabase`.
5. Add provider credentials to local and production environments, select it with `DATA_PROVIDER=supabase`, and update this README's environment table.
6. Build and migrate existing records before directing production traffic to the new provider. Preserve IDs or map them consistently: application code treats IDs as opaque strings. Migrate posts, comments, likes, reviews, views, cover references, and counter values as applicable.
7. Check the adapter against the app workflows: public post listing/detail, all sorts and filters, pagination, admin dashboard and CRUD, likes, views, comments/replies/deletion, reviews/deletion, and sitemap generation.

Changing `DATA_PROVIDER` alone does not install an adapter or migrate records. MongoDB remains the only registered provider until another implementation is added.

## Project files

### App routes and global setup

| Path | Responsibility |
| --- | --- |
| `app/layout.tsx` | Root document, fonts, Clerk provider, global navbar/footer, metadata defaults, and skip link. |
| `app/globals.css` | Global styles, Tailwind layers, theme tokens, animations, and responsive UI styles. |
| `app/page.tsx` | Homepage: hero, featured post, topic highlights, filters, recent post batches, and pagination controls. |
| `app/blog/[slug]/page.tsx` | Published article page, article SEO, sharing/reading controls, engagement, and related posts. |
| `app/admin/page.tsx` | Protected admin dashboard and post list. |
| `app/admin/posts/new/page.tsx` | New draft/post editor page. |
| `app/admin/posts/[id]/edit/page.tsx` | Existing post editor page. |
| `app/about/page.tsx` | About page. |
| `app/privacy/page.tsx` | Privacy information page. |
| `app/guidelines/page.tsx` | Community/comment guidelines. |
| `app/sign-in/[[...sign-in]]/page.tsx` | Clerk sign-in route. |
| `app/sign-up/[[...sign-up]]/page.tsx` | Clerk sign-up route. |
| `components/auth/` | Custom sign-in, sign-up, email verification, password reset, Google callback, account menu, and profile UI backed by Clerk. |
| `app/account/page.tsx` | Signed-in profile settings. |
| `app/sso-callback/page.tsx` | Google authentication callback with custom loading/error states. |
| `app/loading.tsx` | Route loading UI. |
| `app/not-found.tsx` | Not-found page. |
| `app/icon.svg` | Site SVG favicon. |
| `app/opengraph-image.tsx` | Generated social sharing image. |
| `app/sitemap.ts` | Dynamic sitemap with published post URLs. |
| `app/robots.ts` | Robots policy and sitemap link. |

### API routes

| Path | Responsibility |
| --- | --- |
| `app/api/posts/route.ts` | Public post list endpoint (`GET`) and admin post creation (`POST`). |
| `app/api/posts/[id]/route.ts` | Admin post read/update/delete operations. |
| `app/api/posts/[id]/view/route.ts` | Record a post view. |
| `app/api/posts/[id]/like/route.ts` | Toggle the signed-in reader's like. |
| `app/api/posts/[id]/comments/route.ts` | List/create post comments and replies. |
| `app/api/comments/[id]/route.ts` | Delete a comment when allowed. |
| `app/api/posts/[id]/reviews/route.ts` | Read/create or update a post review. |
| `app/api/reviews/[id]/route.ts` | Delete a review when allowed. |
| `app/api/media/route.ts` | Admin-only cover upload to Google Drive. |
| `app/api/media/[fileId]/route.ts` | Stream a stored cover image from Google Drive. |

### UI components

| Path | Responsibility |
| --- | --- |
| `components/blog/Hero.tsx` | Homepage introduction. |
| `components/blog/FeaturedPost.tsx` | Large lead story card. |
| `components/blog/TopicHighlights.tsx` | Homepage topic shortcuts. |
| `components/blog/FilterBar.tsx` | Search, topic selection, and sort controls synced to the URL. |
| `components/blog/PostCard.tsx` | Compact post card with metadata and engagement counts. |
| `components/blog/PostCover.tsx` | Responsive post cover image component. |
| `components/blog/ShareButton.tsx` | Copy/share a canonical post link. |
| `components/blog/ArticleZoom.tsx` | Article reading zoom controls. |
| `components/blog/Markdown.tsx` | Sanitized rich text/article rendering. |
| `components/blog/LikeButton.tsx` | Like action UI. |
| `components/blog/CommentSection.tsx` | Comments and one-level replies UI. |
| `components/blog/ReviewSection.tsx` | Post rating/review UI. |
| `components/blog/ViewTracker.tsx` | Client-side post view tracking. |
| `components/admin/PostEditor.tsx` | Admin draft/publish editor, preview, cover controls, tags, and up to ten end-of-post links. |
| `components/admin/DeleteButton.tsx` | Admin delete confirmation/action. |
| `components/layout/Navbar.tsx` | Main navigation and desktop/mobile menu composition. |
| `components/layout/MobileMenu.tsx` | Responsive small-screen navigation. |
| `components/layout/MobileMenu.css` | Mobile menu animation and styling. |
| `components/layout/Footer.tsx` | Site footer and informational/social links. |
| `components/ui/StatusMark.tsx` | Animated loading status mark. |
| `components/ui/StatusMark.css` | Loading status mark animation styles. |

### Libraries and data

| Path | Responsibility |
| --- | --- |
| `lib/data/index.ts` | Provider contract, registry, and `DATA_PROVIDER` selection. |
| `lib/data/mongodb/db.ts` | MongoDB connection lifecycle. |
| `lib/data/mongodb/models/Post.ts` | Post schema and indexes. |
| `lib/data/mongodb/models/Comment.ts` | Comment schema. |
| `lib/data/mongodb/models/Like.ts` | Like schema. |
| `lib/data/mongodb/models/Review.ts` | Review schema. |
| `lib/data/mongodb/models/View.ts` | View tracking schema. |
| `lib/data/mongodb/queries.ts` | Public/admin reads, sorting, filtering, related content, and sitemap reads. |
| `lib/data/mongodb/posts.ts` | Create/update/delete post operations. |
| `lib/data/mongodb/social.ts` | Comment, review, ownership, and sitemap operations. |
| `lib/data/mongodb/engagement.ts` | Like/view operations and post counter updates. |
| `lib/queries.ts` | Read-service exports consumed by the app. |
| `lib/posts.ts` | Post mutation service exports. |
| `lib/engagement.ts` | Engagement service exports. |
| `lib/validators.ts` | Zod schemas and types for post input/patch validation. |
| `lib/constants.ts` | Topic list, sort choices, image MIME types, and upload size. |
| `lib/auth.ts` | Clerk identity and verified-email admin eligibility. |
| `lib/admin-page-auth.ts` | Admin page guard based on the verified Clerk email allowlist. |
| `lib/drive.ts` | Google Drive upload and private file streaming helpers. |
| `lib/site.ts` | Site name, description, canonical URL, author/contact, and social links. |
| `lib/utils.ts` | Formatting and shared utility helpers. |

### Root configuration

- `package.json`: dependencies and npm scripts.
- `package-lock.json`: npm dependency lockfile; commit it when dependencies change.
- `tsconfig.json`: strict TypeScript settings and `@/*` import alias.
- `next.config.mjs`: Next.js image formats, compression, and security headers.
- `tailwind.config.ts`: Tailwind theme and content paths.
- `postcss.config.mjs`: Tailwind and Autoprefixer setup.
- `middleware.ts`: Clerk sign-in protection for `/admin`; app-level admin email checks run in server page/API guards.
- `.env.local`: local secrets and environment configuration; do not commit.

## SEO, accessibility, and media

- Update the canonical site origin in `NEXT_PUBLIC_SITE_URL`. Site metadata and canonical URLs are configured in `app/layout.tsx` and `lib/site.ts`.
- The icon is SVG. Open Graph/Twitter previews use `app/opengraph-image.tsx`; per-post metadata is generated from the published post. Sitemap and robots routes are generated by Next.js.
- Keep meaningful alt text on editorial cover images. The editor provides an alt-text field.
- Use semantic headings, visible focus states, keyboard-operable controls, and responsive layouts when changing UI. The root layout includes a keyboard skip link.
- Uploaded images accept JPEG, PNG, WebP, or GIF up to 5 MB. Configure a Google Drive Shared Drive folder and grant the service account access if uploads fail due to storage quota or permissions.

## Commands and deployment

```bash
npm run dev        # Start local development
npm run typecheck  # Check TypeScript types
npm test           # Regression checks with isolated persistence substitutes
npm run test:e2e   # Browser flows with mocked writes; no production content is changed
npm run build      # Create a production build
npm run start      # Run the production build locally
```

Set all required environment variables in the production host before deployment. Ensure `NEXT_PUBLIC_SITE_URL` points to the live HTTPS domain and that the Clerk production instance, MongoDB network access, admin email, and optional Google Drive permissions are configured. After changing a provider, run type checking and verify the user workflows listed in [Database and provider changes](#database-and-provider-changes).

Browser tests start a temporary local preview on `http://localhost:3100` and remove their fixture route afterward. Install Chromium with `npx playwright install chromium` once before the first run. The write flows use mocked HTTP responses and regression tests use isolated persistence substitutes; real Google sign-in, email delivery, and publication against production services require an authenticated manual check.

Participant drafts are saved after a short idle period and when the page is hidden or closed. Large or failed saves retain a local recovery copy because browsers limit unload requests. Revision checks reject stale saves, and existing legacy drafts count toward the three-draft limit. Administrators use the existing post editor without that participant limit.

Uploaded covers retain their existing Drive file IDs. Newly uploaded files also record their owner in MongoDB. Public reads serve published covers; private cover previews require the owner or administrator.
