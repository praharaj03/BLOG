const test = require('node:test');
const assert = require('node:assert/strict');
const { Types } = require('mongoose');
const { loadTs } = require('./load-ts.cjs');
const { boundedInteger, formatDate } = loadTs('lib/utils.ts');
const { safeAuthRedirect } = loadTs('lib/auth-navigation.ts');
const { writingDraftInput, postInput, postPatch } = loadTs('lib/validators.ts');
const { matchesImageType } = loadTs('lib/image-validation.ts');
const { remainingWritingDrafts } = loadTs('lib/writing-drafts.ts');
const now = new Date('2026-11-18T10:00:00Z');
const post = { _id: new Types.ObjectId(), title: 'Example article', authorName: 'Writer', slug: 'example', excerpt: '', content: 'A useful article with enough content.', topic: 'Engineering', tags: ['example'], links: [{ _id: new Types.ObjectId(), label: 'Resource', url: 'https://example.com' }], status: 'published', publishedAt: now, createdAt: now, updatedAt: now, viewCount: 0, likeCount: 0, commentCount: 0, reviewCount: 0, ratingAvg: 0, readingTime: 1 };

test('pagination rejects nonfinite and fractional values and bounds large inputs', () => {
  for (const value of [Infinity, NaN, 'Infinity', '1.2', {}, [], undefined, null, '']) assert.equal(boundedInteger(value, 1, 1, 100), 1);
  assert.equal(boundedInteger('6', 1, 1, 100), 6);
  assert.equal(boundedInteger(-10, 1, 1, 100), 1);
  assert.equal(boundedInteger('9999', 1, 1, 100), 100);
});

test('authentication redirects remain on the same origin and avoid loops', () => {
  for (const url of ['https://evil.example', '//evil.example', '/\\evil.example', 'javascript:alert(1)', '/sign-in', '/sign-up/verify', '/sso-callback', '/%0a/\\evil.example']) assert.equal(safeAuthRedirect(url), '/');
  assert.equal(safeAuthRedirect('/request/write?draftId=one#editor'), '/request/write?draftId=one#editor');
  assert.equal(safeAuthRedirect('https://blog.example/admin', 'https://blog.example'), '/admin');
});

test('drafts preserve unfinished fields; publication still requires valid content and links', () => {
  const draft = { title: '', content: '', authorName: 'Writer', topic: 'Engineering', links: [{ label: 'Work in progress', url: 'https://' }], coverUrl: 'https://' };
  assert.equal(writingDraftInput.safeParse(draft).success, true);
  assert.equal(postInput.safeParse({ ...draft, status: 'published' }).success, false);
});

test('visibility-only updates never reset an article’s content, author, tags, or links', () => {
  assert.deepEqual(postPatch.parse({ status: 'draft' }), { status: 'draft' });
  assert.deepEqual(postPatch.parse({ title: 'New title' }), { title: 'New title' });
  assert.deepEqual(postPatch.parse({}), {});
});

test('uploaded content must match its declared image type', () => {
  assert.equal(matchesImageType(Buffer.from('<html>not an image</html>'), 'image/png'), false);
  assert.equal(matchesImageType(Buffer.from([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10]), 'image/png'), true);
  assert.equal(matchesImageType(Buffer.from('GIF89a'), 'image/gif'), true);
  assert.equal(matchesImageType(Buffer.from('RIFF0000WEBP'), 'image/webp'), true);
  assert.equal(matchesImageType(Buffer.from(''), 'image/jpeg'), false);
});

test('published submissions retain unused drafts for the next request', () => {
  const drafts = [{ id: 'one', post: { title: 'First', content: 'first' } }, { id: 'two', post: { title: 'Second', content: 'second' } }];
  const request = { drafts, submittedDraftId: 'one' };
  assert.deepEqual(remainingWritingDrafts(request).map((draft) => draft.id), ['two']);
  assert.equal(request.drafts.length, 2);
  assert.deepEqual(remainingWritingDrafts({ drafts, draft: drafts[0].post }).map((draft) => draft.id), ['two']);
});

function queries(Post, Review = {}) {
  return loadTs('lib/data/mongodb/queries.ts', { './db': { connectDB: async () => {} }, './models/Post': { Post }, './models/Review': { Review }, './models/Comment': {}, './models/View': {}, './models/Like': {} });
}

test('post serialization removes nested MongoDB IDs and serializes dates', () => {
  const result = queries({}).serializePost(post);
  assert.equal(result.createdAt, now.toISOString());
  assert.deepEqual(result.links, [{ label: 'Resource', url: 'https://example.com' }]);
  assert.equal(typeof result.id, 'string');
  assert.equal(JSON.stringify(result).includes('_id'), false);
});

test('listing uses stable sort order and correct skip/limit without mutating records', async () => {
  const calls = {};
  const query = { select() { return this; }, sort(value) { calls.sort = value; return this; }, skip(value) { calls.skip = value; return this; }, limit(value) { calls.limit = value; return this; }, async lean() { return [post]; } };
  const service = queries({ find: () => query, countDocuments: async () => 20 });
  const result = await service.listPosts({ page: 2, limit: 6, skip: 7 });
  assert.equal(calls.skip, 7); assert.equal(calls.limit, 6); assert.equal(calls.sort._id, -1);
  assert.equal(result.items[0].content, ''); assert.equal(post.content, 'A useful article with enough content.');
  await service.listPosts({ page: Infinity, limit: NaN, skip: -2 });
  assert.equal(calls.skip, 0); assert.equal(calls.limit, 9);
});

test('review summary includes all reviews and loads the current reader’s older review', async () => {
  const older = { _id: new Types.ObjectId(), userId: 'reader', authorName: 'Reader', authorImage: '', rating: 2, body: 'Old review', createdAt: now };
  const service = queries({ findById: () => ({ select: () => ({ lean: async () => ({ ratingAvg: 4.2, reviewCount: 123 }) }) }) }, {
    find: () => ({ sort() { return this; }, limit() { return this; }, lean: async () => [] }), findOne: () => ({ lean: async () => older }),
  });
  assert.deepEqual(await service.getReviewSummary('post'), { avg: 4.2, count: 123 });
  assert.equal((await service.getPostReviews('post', 50, 'reader'))[0].body, 'Old review');
});

test('invalid dates do not crash server rendering', () => assert.equal(formatDate('invalid'), ''));

test('only a primary verified admin email grants admin access', async () => {
  const previous = process.env.ADMIN_EMAIL;
  process.env.ADMIN_EMAIL = 'admin@example.com';
  const user = { id: 'reader', primaryEmailAddressId: 'primary', emailAddresses: [{ id: 'primary', emailAddress: 'reader@example.com', verification: { status: 'verified' } }, { id: 'secondary', emailAddress: 'admin@example.com', verification: { status: 'verified' } }] };
  const service = loadTs('lib/auth.ts', { '@clerk/nextjs/server': { currentUser: async () => user } });
  assert.equal(await service.getAdminContext(), null);
  user.primaryEmailAddressId = 'secondary';
  assert.equal((await service.getAdminContext()).email, 'admin@example.com');
  user.emailAddresses[1].verification.status = 'unverified';
  assert.equal(await service.getAdminContext(), null);
  if (previous === undefined) delete process.env.ADMIN_EMAIL; else process.env.ADMIN_EMAIL = previous;
});

test('participant save enforces the authenticated profile name', async () => {
  let saved;
  const route = loadTs('app/api/writing/request/route.ts', {
    '@/lib/auth': { getAdminContext: async () => null, getIdentity: async () => ({ userId: 'reader', name: 'Profile name', email: 'reader@example.com' }) },
    '@/lib/writing': { saveWritingDraft: async (...args) => { saved = args; return { draftId: 'one', draftRevision: 1 }; } },
  });
  const response = await route.PATCH(new Request('http://localhost/api/writing/request', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'save', draftId: 'one', revision: 0, post: { authorName: 'Forged name' } }) }));
  assert.equal(response.status, 200); assert.equal(saved[1].authorName, 'Profile name'); assert.equal(saved[5], 0);
});

test('unauthenticated draft requests stop before reaching persistence', async () => {
  const route = loadTs('app/api/writing/request/route.ts', { '@/lib/auth': { getAdminContext: async () => null, getIdentity: async () => null }, '@/lib/writing': {} });
  assert.equal((await route.GET()).status, 401);
  assert.equal((await route.POST(new Request('http://localhost', { method: 'POST' }))).status, 401);
});

function expression(value, document) {
  if (typeof value === 'string' && value.startsWith('$')) return document[value.slice(1)];
  if (Array.isArray(value)) return value.map((item) => expression(item, document));
  if (!value || typeof value !== 'object') return value;
  const [operation, args] = Object.entries(value)[0];
  const evaluated = expression(args, document);
  if (operation === '$ifNull') return evaluated[0] ?? evaluated[1];
  if (operation === '$size') return evaluated.length;
  if (operation === '$add') return evaluated.reduce((sum, item) => sum + item, 0);
  if (operation === '$ne') return evaluated[0] !== evaluated[1];
  if (operation === '$lt') return evaluated[0] < evaluated[1];
  if (operation === '$cond') return evaluated[0] ? evaluated[1] : evaluated[2];
  throw new Error(`Unexpected query expression ${operation}`);
}

function writingService(request) {
  const query = (value) => ({ lean: async () => value, then: (resolve, reject) => Promise.resolve(value).then(resolve, reject) });
  const matchesRevision = (value, condition) => !condition || condition.some((branch) => branch.revision === value || branch.revision?.$exists === false && value === undefined);
  const WritingRequest = {
    exists: async () => request.active && request.status === 'writing',
    findOneAndUpdate(filter, update) {
      if (filter.userId !== request.userId || !request.active || request.status !== filter.status) return query(null);
      if (filter.$expr && !expression(filter.$expr, request)) return query(null);
      const selection = filter.drafts?.$elemMatch;
      const draft = selection && request.drafts.find((entry) => entry.id === selection.id && matchesRevision(entry.revision, selection.$or));
      if (selection && !draft) return query(null);
      for (const [key, value] of Object.entries(update.$set ?? {})) {
        if (key.startsWith('drafts.$.')) draft[key.slice(9)] = value;
        else request[key] = value;
      }
      for (const [key, value] of Object.entries(update.$inc ?? {})) {
        if (key.startsWith('drafts.$.')) draft[key.slice(9)] = (draft[key.slice(9)] ?? 0) + value;
        else request[key] = (request[key] ?? 0) + value;
      }
      if (update.$push?.drafts) request.drafts.push(update.$push.drafts);
      return query(structuredClone(request));
    },
  };
  return loadTs('lib/writing.ts', {
    '@/lib/data/mongodb/db': { connectDB: async () => {} },
    '@/lib/data/mongodb/models/Post': {}, '@/lib/data/mongodb/models/Review': {}, '@/lib/data/mongodb/posts': {},
    '@/lib/data/mongodb/models/WritingRequest': { WritingRequest, WritingBan: { exists: async () => false } },
  });
}

function writingRequest() {
  return { _id: 'request', userId: 'reader', name: 'Reader', email: 'reader@example.com', active: true, status: 'writing', draft: null, drafts: [], requestedAt: now, updatedAt: now };
}

test('the fourth participant draft is rejected without changing the first three', async () => {
  const request = writingRequest();
  const service = writingService(request);
  await service.createWritingDraft('reader', 'Reader');
  await service.createWritingDraft('reader', 'Reader');
  await service.createWritingDraft('reader', 'Reader');
  await assert.rejects(() => service.createWritingDraft('reader', 'Reader'), /up to 3 drafts/);
  assert.equal(request.drafts.length, 3);
  assert.equal(new Set(request.drafts.map((draft) => draft.id)).size, 3);
});

test('legacy drafts count toward the same limit', async () => {
  const request = writingRequest(); request.draft = { title: 'Existing legacy draft' };
  const service = writingService(request);
  await service.createWritingDraft('reader', 'Reader'); await service.createWritingDraft('reader', 'Reader');
  await assert.rejects(() => service.createWritingDraft('reader', 'Reader'), /up to 3 drafts/);
  assert.equal(request.draft.title, 'Existing legacy draft'); assert.equal(request.drafts.length, 2);
});

test('stale draft saves are rejected and cannot overwrite a newer revision', async () => {
  const request = writingRequest();
  request.drafts = [{ id: 'one', post: { title: 'Original' }, revision: 0, updatedAt: now }];
  const service = writingService(request);
  const saved = await service.saveWritingDraft('reader', { title: 'Newer' }, false, undefined, 'one', 0);
  assert.equal(saved.draftRevision, 1);
  await assert.rejects(() => service.saveWritingDraft('reader', { title: 'Stale' }, false, undefined, 'one', 0), /changed in another tab/);
  assert.equal(request.drafts[0].post.title, 'Newer');
  await service.saveWritingDraft('reader', { title: 'Ready to submit' }, true, 'Please review', 'one', 1);
  assert.equal(request.status, 'submitted'); assert.equal(request.submittedDraftId, 'one');
  await assert.rejects(() => service.saveWritingDraft('reader', { title: 'Late autosave' }, false, undefined, 'one', 2));
  assert.equal(request.draft.title, 'Ready to submit');
});

test('article sections render in the required reading order', async () => {
  const React = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const heading = (text) => () => React.createElement('h2', null, text);
  const mocks = {
    '@/lib/queries': { getPostReviews: async () => [], getPostComments: async () => [], hasLiked: async () => false, getRelatedPosts: async () => [{ ...post, id: String(post._id) }] },
    '@/components/blog/Markdown': { Markdown: ({ children }) => React.createElement('div', null, children) },
    '@/components/blog/ReviewSection': { ReviewSection: heading('Reviews section') },
    '@/components/blog/CommentSection': { CommentSection: heading('Comments section') },
    '@/components/blog/ArticleZoom': { ArticleZoom: ({ children }) => React.createElement('div', null, children) },
    '@/components/blog/LikeButton': { LikeButton: () => null },
    '@/components/blog/ViewTracker': { ViewTracker: () => null },
    '@/components/blog/ShareButton': { ShareButton: () => null },
    '@/components/blog/PostCover': { PostCover: () => null },
    '@/components/blog/PostCard': { PostCard: () => null },
    '@/components/layout/ReadingProgress': { ReadingProgress: () => null },
  };
  const { PostArticle } = loadTs('components/blog/PostArticle.tsx', mocks);
  const html = renderToStaticMarkup(await PostArticle({ post: { ...post, id: String(post._id), publishedAt: now.toISOString(), updatedAt: now.toISOString() }, admin: null, identity: null }));
  assert.ok(html.indexOf(post.content) < html.indexOf('Reviews section'));
  assert.ok(html.indexOf('Reviews section') < html.indexOf('Comments section'));
  assert.ok(html.indexOf('Comments section') < html.indexOf('Continue reading'));
});

test('concurrent slug collisions retry rather than losing a post creation', async () => {
  let collided = false;
  const service = loadTs('lib/data/mongodb/posts.ts', {
    './db': { connectDB: async () => {} },
    './models/Post': { Post: {
      exists: async ({ slug }) => collided && slug === 'example-article',
      create: async (input) => {
        if (!collided) { collided = true; throw Object.assign(new Error('Duplicate slug'), { code: 11000, keyPattern: { slug: 1 } }); }
        return { ...input, _id: new Types.ObjectId() };
      },
    } }, './models/Like': {}, './models/Review': {}, './models/Comment': {}, './models/View': {},
  });
  const result = await service.createPost(postInput.parse(post));
  assert.equal(result.slug, 'example-article-2');
});

test('private Drive files are not exposed through the public media proxy', async () => {
  let streamed = false;
  const route = loadTs('app/api/media/[fileId]/route.ts', {
    '@/lib/drive': { streamDriveFile: async () => { streamed = true; throw new Error('Should not stream'); } },
    '@/lib/auth': { getAdminContext: async () => null, getIdentity: async () => null },
    '@/lib/data/mongodb/db': { connectDB: async () => {} },
    '@/lib/data/mongodb/models/Post': { Post: { exists: async () => false } },
    '@/lib/data/mongodb/models/WritingRequest': {}, '@/lib/data/mongodb/models/MediaUpload': {},
  });
  const response = await route.GET(new Request('http://localhost/api/media/private-file-id'), { params: Promise.resolve({ fileId: 'private-file-id' }) });
  assert.equal(response.status, 404); assert.equal(streamed, false);
});

test('Drive image streaming supports both Node and Web response streams', async () => {
  const { Readable } = require('node:stream');
  const names = ['GOOGLE_SERVICE_ACCOUNT_EMAIL', 'GOOGLE_PRIVATE_KEY'];
  const previous = names.map((name) => process.env[name]);
  process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL = 'tests@example.com';
  process.env.GOOGLE_PRIVATE_KEY = '-----BEGIN PRIVATE KEY-----\nfake-test-value\n-----END PRIVATE KEY-----';
  try {
    for (const web of [false, true]) {
      const stream = web ? new ReadableStream({ start(controller) { controller.enqueue(new Uint8Array([1, 2, 3])); controller.close(); } }) : Readable.from(Buffer.from([1, 2, 3]));
      const service = loadTs('lib/drive.ts', { googleapis: { google: { auth: { JWT: class {} }, drive: () => ({ files: { get: async () => ({ data: stream, headers: web ? new Headers({ 'content-type': 'image/png' }) : { 'content-type': 'image/png' } }) } }) } } });
      const result = await service.streamDriveFile('file-id');
      assert.equal(result.contentType, 'image/png');
      assert.deepEqual(Array.from(new Uint8Array(await new Response(result.body).arrayBuffer())), [1, 2, 3]);
    }
  } finally {
    names.forEach((name, index) => { if (previous[index] === undefined) delete process.env[name]; else process.env[name] = previous[index]; });
  }
});

test('repeated query parameters cannot crash homepage search', async () => {
  let options;
  const noop = () => null;
  const { default: HomePage } = loadTs('app/page.tsx', {
    '@/lib/queries': { listPosts: async (value) => { options = value; return { items: [], total: 0 }; }, getPostsByTopics: async () => ({}) },
    '@/components/blog/Hero': { Hero: noop }, '@/components/blog/FilterBar': { FilterBar: noop },
    '@/components/blog/PostFeed': { PostFeed: noop }, '@/components/blog/TopicsSection': { TopicsSection: noop },
    '@/components/blog/FeaturedPost': { FeaturedPost: noop },
  });
  await HomePage({ searchParams: Promise.resolve({ q: ['first', 'second'], page: 'Infinity' }) });
  assert.equal(options.q, undefined); assert.equal(options.page, 1);
});
