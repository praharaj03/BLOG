# Praharaj Blog

A Next.js blog with an admin editor, topic filters, comments, likes, reviews, and image uploads.

## Local setup

1. Install packages with `npm install`.
2. Create `.env.local` and configure `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `ADMIN_EMAIL`, `MONGODB_URI`, `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_PRIVATE_KEY`, `GOOGLE_DRIVE_FOLDER_ID`, and `NEXT_PUBLIC_SITE_URL` as needed.
3. Start the development server with `npm run dev`.

The current data provider is MongoDB. Set `DATA_PROVIDER=mongodb` and provide `MONGODB_URI`. If `DATA_PROVIDER` is omitted, the app defaults to MongoDB.

Useful scripts:

- `npm run dev` starts the local server.
- `npm run build` creates a production build.
- `npm run typecheck` checks TypeScript types.

## Database provider structure

Application code calls the provider facade in `lib/data/index.ts` through the services in `lib/queries.ts`, `lib/posts.ts`, and `lib/engagement.ts`. API routes and the sitemap use the same facade. MongoDB connection setup, Mongoose models, and Mongo query logic are isolated in `lib/data/mongodb/`.

The facade exposes a `DataProvider` contract. Its operations return application values (plain post, comment, and review data), so pages and components do not need MongoDB query syntax or Mongoose documents. Keep database-specific code inside an adapter.

The contract covers post listing and filtering, post lookup and editing, dashboard and sitemap data, comment creation and deletion, review creation and deletion, likes, views, and engagement counters. Preserve the behavior of the existing adapter when implementing another one: public queries include published posts only; topic, search, sorting, and pagination options must be honored; comments have one reply level; a user has one review and one like per post; and likes, views, comments, and reviews update the post counters used by the UI.

### Adding SQL or Supabase later

1. Add an adapter directory such as `lib/data/supabase/` or `lib/data/sql/`.
2. Implement the operations represented by `DataProvider` in `lib/data/index.ts`. Use the Mongo adapter as a behavior reference for filtering, ordering, pagination, counters, and ownership rules.
3. Make the adapter satisfy the `DataProvider` type. This catches differences in the app-facing contract at compile time.
4. Register it in the `providers` map in `lib/data/index.ts`, keyed by the provider name you want to use (for example, `supabase`).
5. Add the new provider's credentials to the deployment environment and set `DATA_PROVIDER=supabase`.
6. Migrate the existing MongoDB records into the new database before switching production traffic. Keep ID handling in the adapter: the rest of the app treats IDs as opaque strings.
7. Run `npm run typecheck`, then verify post listing, admin editing, likes, views, comments, reviews, and sitemap generation against the new adapter.

The existing MongoDB adapter remains the default until another adapter is implemented and registered. Switching providers does not migrate data automatically; data migration and any schema changes are part of adding the new adapter.
