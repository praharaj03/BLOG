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

Open `http://localhost:3000`. To enter `/admin`, sign in with Clerk using the account whose primary, verified email matches `ADMIN_EMAIL`, then complete the separate email-code check. Admin-code delivery also requires the Resend and session-secret variables below.

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Yes for authentication | Clerk's public key, used by the Clerk Next.js SDK. |
| `CLERK_SECRET_KEY` | Yes for authentication | Clerk's server-side secret. Keep private. |
| `ADMIN_EMAIL` | Yes for admin access | The primary verified Clerk email allowed to administer the blog. |
| `ADMIN_SESSION_SECRET` | Yes for admin access | Random secret of at least 32 bytes used to hash email codes and sign the admin session cookie. Generate a secret; do not reuse the Clerk secret. |
| `RESEND_API_KEY` | Yes for admin access | Resend API key used to deliver admin verification codes. Keep private. |
| `ADMIN_OTP_FROM` | Yes for admin access | For no-domain testing, use `Praharaj Blog <onboarding@resend.dev>` and send only to the email address on your Resend account. For other recipients, use a sender on a domain verified with Resend. |
| `MONGODB_URI` | Yes with MongoDB | MongoDB connection string. Keep private. |
| `DATA_PROVIDER` | Optional | Registered provider name. Currently only `mongodb` is registered; defaults to `mongodb`. |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | Needed for Drive uploads | Service account email used by the Drive API. |
| `GOOGLE_PRIVATE_KEY` | Needed for Drive uploads | Service account PEM key. In hosting settings, represent newlines as `\\n`; the app converts them to newlines. Keep private. |
| `GOOGLE_DRIVE_FOLDER_ID` | Needed for Drive uploads | Destination folder ID. The service account must be allowed to add files to the folder (Shared Drive access may be needed). |
| `NEXT_PUBLIC_SITE_URL` | Recommended | Canonical public origin, e.g. `https://example.com`; used for metadata, canonical URLs, sitemap, robots, and share links. |

Never commit `.env.local`, service account credentials, or production secrets. Generate `ADMIN_SESSION_SECRET` with a cryptographically secure random value of 32 bytes or more (for example, `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`). Set the same value in each application instance so signed admin sessions work across deployments. The app can use an externally hosted cover image URL instead of Drive; uploaded covers use the Drive variables.

For no-domain testing, create a Resend API key, keep `ADMIN_OTP_FROM="Praharaj Blog <onboarding@resend.dev>"`, and make sure `ADMIN_EMAIL` is the same address used to create the Resend account and is also the Clerk admin's primary verified email. Resend restricts its test sender to the Resend account owner's address. To send to a different recipient, verify a domain you control with Resend and change `ADMIN_OTP_FROM` to an address on that domain. Set these variables locally and in Vercel Project Settings > Environment Variables, then restart local development or redeploy Vercel. Copy the value of `ADMIN_SESSION_SECRET` from your local `.env` into Vercel, or generate a different stable secret there; keep it the same across deployments. If `RESEND_API_KEY` is missing, admin code delivery fails closed and the dashboard remains inaccessible.

## How to use the site

### Readers

- Browse recent posts from the homepage, search by title, excerpt, or tags, filter by topic, and sort by latest, most viewed, most liked, or top rated.
- The homepage fetches five posts per batch. **Show more** moves to the next batch and replaces the current batch; it appears only when at least five posts remain. **Previous five** returns to the prior batch. A featured article is the newest post on the first unfiltered/latest view when there is more than one result, and it counts as one of that batch's five posts.
- Open `/blog/<slug>` to read an article. Article pages include the cover, metadata, share control, adjustable reading zoom, and related posts. Author links added in the editor are displayed at the end of the article (up to ten).
- Sharing copies a dedicated URL for the post. Anyone with the URL can read a published post. Like, comment, and review actions require a signed-in reader.
- Visit `/about`, `/privacy`, and `/guidelines` for site information and policies.

### Administrator

1. Sign in through the site with the Clerk account whose primary, verified email is `ADMIN_EMAIL`.
2. Open `/admin`. If this Clerk session has not completed the admin code check, the site sends a six-character uppercase alphanumeric one-time code to `ADMIN_EMAIL` when **Send verification code** is selected on `/admin-verify`.
3. Enter the code within ten minutes. A correct code creates a signed, HttpOnly admin session cookie tied to that Clerk session. Admin authorization expires after 72 hours, even if the Clerk session remains active; signing out of Clerk also invalidates the admin cookie because it is bound to that Clerk session ID.
4. Codes are single-use, limited to five guesses, with a 60-second resend cooldown and a maximum of five sends per hour. MongoDB stores only an HMAC of the code and automatically expires challenge/rate-limit data.
5. After verification, choose a new post or edit an existing one in `/admin`.
6. Add a title, summary, body, topic, optional comma-separated tags, and optional cover image. Cover images may be supplied as an HTTP(S) URL or uploaded from the device to Google Drive. Add up to ten labelled HTTP(S) links to appear at the end of the post.
7. Use the editor's write/preview tabs and **Preview full post** control to review the work. The editor warns before leaving with unsaved edits.
8. Choose **Save as draft** or **Publish**. Public listing, post pages, sitemap entries, and SEO metadata use published posts; drafts remain for admin editing.
9. Edit or delete posts from the admin dashboard. Every admin page and write API checks the server-verified Clerk identity and the signed 72-hour code session; hiding admin controls in the UI is not the security boundary.

## Request and publishing workflows

```text
Browser page / client component
  |
  +-- public reads -------> lib/queries.ts ------+
  +-- post writes --------> lib/posts.ts --------+--> lib/data/index.ts
  +-- engagement ---------> lib/engagement.ts ----+        |
  +-- admin email code ---> verification API -----+        +--> MongoDB / Mongoose
                                                           +--> Resend email API
```

- Server-rendered pages use the same service facade as API routes. Keep Mongo query syntax and Mongoose documents inside the Mongo adapter.
- Admin create/update/delete APIs validate input and require `getAdminContext()`.
- Admin login is step-up verification: after Clerk sign-in, the server checks the verified primary email against `ADMIN_EMAIL`; a one-time email code must then be verified before `/admin` or any privileged write is authorized. The signed HttpOnly admin cookie is bound to the Clerk user and current Clerk session, and expires after 72 hours. This is an application-level admin authorization session; Clerk's general reader session settings are unchanged.
- Admin verification codes are sent through Resend. MongoDB stores a keyed hash, expiry, failed attempts, and per-admin send limits; the raw code is never persisted. Set `RESEND_API_KEY`, `ADMIN_OTP_FROM`, and `ADMIN_SESSION_SECRET` before attempting admin verification.
- `/admin-verify` requests and checks one-time codes; its endpoints are `/api/admin/verification/request` and `/api/admin/verification/verify`.
- Reader comments, likes, and reviews use Clerk identity. Guests can read public posts but cannot submit engagement actions.
- Post counters are maintained by engagement services for sorting and display. The adapter owns persistence details and returns plain application values.
- Post media is stored in Google Drive; only the Drive file ID is persisted for uploaded covers. `/api/media/[fileId]` streams the file through the server.
- `app/sitemap.ts` obtains published post URLs from the selected data provider. `app/robots.ts` publishes the sitemap location and excludes admin/API/auth routes.

## Database and provider changes

### Current structure

- `lib/data/index.ts` defines the app-facing `DataProvider` shape, registers providers, and selects `DATA_PROVIDER` (default: `mongodb`).
- `lib/data/mongodb/` is the MongoDB adapter. It contains connection setup, Mongoose models, query operations, post mutations, social operations, and engagement counters.
- `lib/queries.ts`, `lib/posts.ts`, and `lib/engagement.ts` are stable service facades used by the app. Keep imports from pages and API routes pointed at these facades (or the provider facade for sitemap reads), not at adapter internals.
- The adapter contract is inferred from the Mongo adapter, so implementing an adapter means supplying the same operation names and compatible input/output types. This includes storing and consuming the admin OTP challenge and enforcing its expiry, attempt limit, resend cooldown, and hourly send cap.

### Add a SQL or Supabase adapter

1. Create a provider folder, for example `lib/data/supabase/` or `lib/data/sql/`. Put provider-specific clients, mappings, and query code there.
2. Implement every operation currently assigned to the `mongodb` object in `lib/data/index.ts`. Return plain app-facing values, not provider-specific records or query builders.
3. Preserve app behavior: public listing includes published posts only; search, topic, sorting, and pagination are honored; comments allow one reply level; a reader has one like and one review per post; writes enforce ownership/admin rules; and engagement counters stay current.
4. Register the adapter in the `providers` map in `lib/data/index.ts` under a stable key such as `supabase`.
5. Add provider credentials to local and production environments, select it with `DATA_PROVIDER=supabase`, and update this README's environment table.
6. Build and migrate existing records before directing production traffic to the new provider. Preserve IDs or map them consistently: application code treats IDs as opaque strings. Migrate posts, comments, likes, reviews, views, cover references, and counter values as applicable. Implement short-lived OTP challenge storage and rate limiting in the new provider too.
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
| `app/admin-verify/page.tsx` | Step-up email-code verification for the configured admin identity. |
| `app/admin/posts/new/page.tsx` | New draft/post editor page. |
| `app/admin/posts/[id]/edit/page.tsx` | Existing post editor page. |
| `app/about/page.tsx` | About page. |
| `app/privacy/page.tsx` | Privacy information page. |
| `app/guidelines/page.tsx` | Community/comment guidelines. |
| `app/sign-in/[[...sign-in]]/page.tsx` | Clerk sign-in route. |
| `app/sign-up/[[...sign-up]]/page.tsx` | Clerk sign-up route. |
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
| `app/api/admin/verification/request/route.ts` | Admin-only six-character code generation, rate limits, and Resend delivery. |
| `app/api/admin/verification/verify/route.ts` | Validates and consumes a code, then sets the 72-hour admin session cookie. |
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
| `components/admin/AdminVerificationForm.tsx` | Request/resend and submit the admin email code. |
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
| `lib/data/mongodb/models/AdminOtpChallenge.ts` | Hashed admin code, expiry, guess count, and resend-rate state with TTL cleanup. |
| `lib/data/mongodb/queries.ts` | Public/admin reads, sorting, filtering, related content, and sitemap reads. |
| `lib/data/mongodb/posts.ts` | Create/update/delete post operations. |
| `lib/data/mongodb/social.ts` | Comment, review, ownership, and sitemap operations. |
| `lib/data/mongodb/engagement.ts` | Like/view operations and post counter updates. |
| `lib/data/mongodb/security.ts` | Atomic admin code issue/consume operations and resend/attempt limits. |
| `lib/queries.ts` | Read-service exports consumed by the app. |
| `lib/posts.ts` | Post mutation service exports. |
| `lib/engagement.ts` | Engagement service exports. |
| `lib/validators.ts` | Zod schemas and types for post input/patch validation. |
| `lib/constants.ts` | Topic list, sort choices, image MIME types, and upload size. |
| `lib/auth.ts` | Clerk identity, verified-email admin eligibility, and signed admin-session checks. |
| `lib/admin-session.ts` | HMAC code hashing, signed 72-hour token creation, and cookie verification. |
| `lib/admin-page-auth.ts` | Admin page guard that sends eligible admins to code verification. |
| `lib/email/admin-verification.ts` | Responsive branded HTML and plain-text email containing the copy/paste code. |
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
- `middleware.ts`: Clerk sign-in protection for `/admin`; app-level admin OTP checks run in server page/API guards.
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
npm run build      # Create a production build
npm run start      # Run the production build locally
```

Set all required environment variables in the production host before deployment. Ensure `NEXT_PUBLIC_SITE_URL` points to the live HTTPS domain and that the Clerk production instance, MongoDB network access, admin email, and optional Google Drive permissions are configured. After changing a provider, run type checking and verify the user workflows listed in [Database and provider changes](#database-and-provider-changes).
