import { test, expect, type Page } from "@playwright/test";

const fixture = (kind: string) => `/qa-regression-preview?kind=${kind}`;

async function mockDrafts(page: Page, options: { delay?: number; fail?: boolean } = {}) {
  const saves: { revision: number; post: { title: string; content: string; authorName: string } }[] = [];
  let revision = 0;
  await page.route("**/api/writing/request", async (route) => {
    if (options.fail) return route.abort();
    const payload = route.request().postDataJSON();
    saves.push(payload);
    if (options.delay) await new Promise((resolve) => setTimeout(resolve, options.delay));
    if (payload.revision !== revision) return route.fulfill({ status: 409, json: { error: "Draft changed in another tab." } });
    revision += 1;
    return route.fulfill({ json: { draftId: "test-draft", draftRevision: revision } });
  });
  return saves;
}

test('topics expand one at a time and reveal six more posts', async ({ page }) => {
  await page.goto(fixture("topics"));
  const engineering = page.getByRole("button", { name: /Engineering 7 posts/ });
  const science = page.getByRole("button", { name: /Science 7 posts/ });
  await engineering.click();
  await expect(engineering).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator('#topics [aria-hidden="false"] a')).toHaveCount(6);
  await page.getByRole("button", { name: "Show more", exact: true }).click();
  await expect(page.locator('#topics [aria-hidden="false"] a')).toHaveCount(7);
  await science.click();
  await expect(engineering).toHaveAttribute("aria-expanded", "false");
  await expect(science).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator('#topics [aria-hidden="false"] a')).toHaveCount(6);
});

test('show more appends six posts, shows loading, and hides at the end', async ({ page }) => {
  await page.route("**/api/posts?**", async (route) => {
    const skip = Number(new URL(route.request().url()).searchParams.get("skip"));
    const items = Array.from({ length: Math.min(6, 20 - skip) }, (_, index) => ({ id: String(skip + index), title: `Article ${skip + index + 1}`, slug: `test-${skip + index + 1}`, authorName: "Test writer", excerpt: "Example", topic: "Engineering", tags: [], links: [], coverFileId: null, coverUrl: null, coverAlt: "", publishedAt: "2026-11-18T10:00:00Z", readingTime: 1, viewCount: 0, likeCount: 0, commentCount: 0, reviewCount: 0, ratingAvg: 0 }));
    await new Promise((resolve) => setTimeout(resolve, 400));
    await route.fulfill({ json: { items, total: 20 } });
  });
  await page.goto(fixture("feed"));
  const cards = page.getByTestId("fixture").locator('a[href^="/blog/"]');
  await expect(cards).toHaveCount(6);
  await page.getByRole("button", { name: "Show more" }).click();
  await expect(page.getByRole("button", { name: "Loading…" })).toBeDisabled();
  await expect(cards).toHaveCount(12);
  await page.getByRole("button", { name: "Show more" }).click();
  await expect(cards).toHaveCount(18);
  await page.getByRole("button", { name: "Show more" }).click();
  await expect(cards).toHaveCount(20);
  await expect(page.getByRole("button", { name: "Show more" })).toHaveCount(0);
});

test('participants can save unfinished drafts and cannot edit their author name', async ({ page }) => {
  const saves = await mockDrafts(page);
  await page.goto(fixture("editor"));
  await expect(page.getByRole("textbox", { name: "Author name" })).toBeDisabled();
  await page.getByRole("textbox", { name: "Post title", exact: true }).fill("A");
  await page.getByRole("textbox", { name: "Blog content" }).fill("Half");
  await page.getByRole("button", { name: "Save writing draft" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Writing draft saved." })).toBeVisible();
  expect(saves.at(-1)?.post.title).toBe("A");
  expect(saves.at(-1)?.post.content).toContain("Half");
  expect(saves.at(-1)?.post.authorName).toBe("Profile name");
});

test('manual saves wait for an in-flight autosave and keep the newest edits', async ({ page }) => {
  const saves = await mockDrafts(page, { delay: 600 });
  await page.goto(fixture("editor"));
  const content = page.getByRole("textbox", { name: "Blog content" });
  await content.fill("First draft version");
  await expect.poll(() => saves.length).toBe(1);
  await content.fill("The newest version must be preserved");
  await page.getByRole("button", { name: "Save writing draft" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Writing draft saved." })).toBeVisible();
  expect(saves.at(-1)?.revision).toBe(1);
  expect(saves.at(-1)?.post.content).toContain("newest version");
  await expect(content).toHaveText("The newest version must be preserved");
});

test('failed saves retain a local copy that can be recovered on reload', async ({ page }) => {
  await mockDrafts(page, { fail: true });
  page.on("dialog", (dialog) => dialog.accept());
  await page.goto(fixture("editor"));
  await page.getByRole("textbox", { name: "Blog content" }).fill("Keep this unfinished work after reload");
  await expect.poll(() => page.evaluate(() => localStorage.getItem("writing-draft:test-draft"))).toContain("unfinished work");
  await page.reload();
  await expect(page.getByRole("textbox", { name: "Blog content" })).toHaveText("Keep this unfinished work after reload");
});

test('reply typing retains focus, and network failures allow retry', async ({ page }) => {
  await page.route("**/api/posts/post/comments", (route) => route.abort());
  await page.goto(fixture("comments"));
  await page.getByRole("button", { name: "Reply", exact: true }).click();
  const reply = page.getByPlaceholder("Reply to Other reader");
  await reply.pressSequentially("A reply that keeps the keyboard focus", { delay: 10 });
  await expect(reply).toBeFocused();
  await expect(reply).toHaveValue("A reply that keeps the keyboard focus");
  await page.getByRole("button", { name: "Reply", exact: true }).last().click();
  await expect(page.getByRole("alert").filter({ hasText: /Could not post comment/ }).last()).toBeVisible();
  await expect(page.getByRole("button", { name: "Reply", exact: true }).last()).toBeEnabled();
});

test('review editing starts with the existing rating and uses the full aggregate', async ({ page }) => {
  let submittedRating = 0;
  await page.route("**/api/posts/post/reviews", (route) => {
    submittedRating = route.request().postDataJSON().rating;
    return route.fulfill({ json: { reviews: [], summary: { avg: 4.3, count: 124 } } });
  });
  await page.goto(fixture("reviews"));
  await expect(page.getByPlaceholder("What did you think? (optional)")).toHaveValue("My existing review");
  await expect(page.getByRole("radio", { name: "2 stars", exact: true })).toHaveAttribute("aria-checked", "true");
  await page.getByRole("button", { name: "Update review" }).click();
  await expect(page.getByText(/124 reviews/)).toBeVisible();
  expect(submittedRating).toBe(2);
});

test('custom authentication, mobile navigation, and simple loading render', async ({ page }) => {
  await page.goto("/sign-in?redirect_url=%2Frequest");
  await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
  await expect(page.getByLabel("Email address", { exact: true })).toBeVisible();
  await expect(page.locator('.cl-rootBox, .cl-signIn-root, .cl-userButton-root')).toHaveCount(0);
  await page.getByRole("link", { name: "Create an account", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Join the conversation" })).toBeVisible();
  await expect(page).toHaveURL(/redirect_url=%2Frequest/);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Open navigation menu" }).click();
  const menu = page.getByRole("navigation", { name: "Mobile navigation" });
  await expect(menu.getByRole("link", { name: /Topics/ })).toHaveAttribute("href", "/#topics");
  await expect(menu.getByRole("link", { name: /Dashboard|New post|Writing queue/ })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Open navigation menu" })).toBeFocused();
  await page.goto(fixture("loading"));
  await expect(page.getByRole("status").filter({ hasText: "Loading…" })).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('anonymous write endpoints reject requests before any data mutation', async ({ request }) => {
  expect((await request.post('/api/writing/request')).status()).toBe(401);
  expect((await request.post('/api/admin/writing', { data: { action: "approve", requestId: "000000000000000000000001" } })).status()).toBe(403);
  expect((await request.post('/api/posts', { data: {} })).status()).toBe(403);
});

test('admins can edit author names and pasted HTML is sanitized', async ({ page }) => {
  await page.goto(fixture("admin"));
  const author = page.getByRole("textbox", { name: "Author name" });
  await expect(author).toBeEnabled();
  await author.fill("Corrected author name");
  const content = page.getByRole("textbox", { name: "Blog content" });
  await content.focus();
  await content.evaluate((editor) => {
    const clipboard = new DataTransfer();
    clipboard.setData("text/html", '<p onclick="alert(1)">Safe text</p><img src="/missing-test-image" onerror="alert(1)"><script>alert(1)</script><a href="javascript:alert(1)">Example link</a>');
    editor.dispatchEvent(new ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData: clipboard }));
  });
  await expect(content).toContainText("Safe text");
  const html = await content.innerHTML();
  expect(html).not.toMatch(/onclick|onerror|<script|javascript:/i);
});

test('search input follows browser back navigation', async ({ page }) => {
  await page.goto(`${fixture("filters")}&q=alpha`);
  const search = page.getByRole("searchbox", { name: "Search posts" });
  await expect(search).toHaveValue("alpha");
  await search.fill("beta");
  await expect(page).toHaveURL(/q=beta/);
  await page.goBack();
  await expect(search).toHaveValue("alpha");
  const topic = page.getByRole("button", { name: "Topic: All topics" });
  await topic.click();
  await page.keyboard.press("Escape");
  await expect(topic).toBeFocused();
});

test('existing rich text survives saving and a server refresh', async ({ page }) => {
  const saves = await mockDrafts(page);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(fixture("existing"));
  const content = page.getByRole("textbox", { name: "Blog content" });
  await expect(content).toContainText("Previously saved content with formatting.");
  await page.getByRole("button", { name: "Save writing draft" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Writing draft saved." })).toBeVisible();
  await expect(content).toContainText("Previously saved content with formatting.");
  expect(saves.at(-1)?.post.content).toContain("<p>Previously saved content with formatting.</p>");
  expect(errors).toEqual([]);
});
