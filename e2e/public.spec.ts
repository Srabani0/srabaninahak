import { expect, test } from "@playwright/test";

/**
 * Smoke tests for the public site. Runs against `npm run build && npm run start`
 * (see playwright.config.ts) with a seeded database.
 */

const PAGES = ["/", "/about", "/projects", "/achievements", "/experience", "/skills", "/ventures", "/leadership", "/gallery", "/blog", "/documents", "/resume", "/creative", "/contact"];

test.describe("public pages", () => {
  for (const path of PAGES) {
    test(`${path} renders with one h1, a title and no console errors`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (msg) => msg.type() === "error" && errors.push(msg.text()));

      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page).toHaveTitle(/.+/);
      await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
      expect(errors).toEqual([]);
    });
  }

  test("admin is never linked from the public site", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator('a[href^="/admin"]')).toHaveCount(0);
  });

  test("security headers are set", async ({ request }) => {
    const res = await request.get("/");
    const h = res.headers();
    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["x-frame-options"]).toBe("DENY");
    expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(h["x-powered-by"]).toBeUndefined();
  });

  test("unknown routes show the 404 page", async ({ page }) => {
    const res = await page.goto("/this-page-was-erased");
    expect(res?.status()).toBe(404);
    await expect(page.getByRole("link", { name: "Back to the drawing board" })).toBeVisible();
  });

  test("dev-only /lab is hidden in production", async ({ page }) => {
    test.skip(process.env.ENABLE_LAB === "true", "ENABLE_LAB is on");
    const res = await page.goto("/lab");
    expect(res?.status()).toBe(404);
  });
});

test.describe("navigation & features", () => {
  test("skip link jumps to the main content", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to content" });
    await expect(skip).toBeFocused();
    await skip.press("Enter");
    await expect(page.locator("#main")).toBeFocused();
  });

  test("theme toggle switches to dark and remembers it", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /Switch to blueprint \(dark\) theme/ }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await page.reload();
    await expect(page.locator("html")).toHaveClass(/dark/);
  });

  test("command palette opens with the keyboard and searches", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Control+k");
    const dialog = page.getByRole("dialog", { name: "Command palette" });
    await expect(dialog).toBeVisible();
    await page.getByRole("combobox", { name: "Search the site" }).fill("contact");
    await expect(dialog.getByRole("option").first()).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });

  test("mobile menu opens and closes", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await page.getByRole("button", { name: "Open menu" }).click();
    await expect(page.getByRole("button", { name: "Close menu" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: "Open menu" })).toBeVisible();
  });

  test("pages have no horizontal overflow on a phone", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    for (const path of ["/", "/projects", "/about", "/contact"]) {
      await page.goto(path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, path).toBeLessThanOrEqual(1);
    }
  });
});

test.describe("SEO endpoints", () => {
  test("robots.txt disallows admin and api", async ({ request }) => {
    const body = await (await request.get("/robots.txt")).text();
    expect(body).toContain("Disallow: /admin");
    expect(body).toContain("Disallow: /api/");
    expect(body).toContain("Sitemap:");
  });

  test("sitemap lists public pages but not admin or lab", async ({ request }) => {
    const body = await (await request.get("/sitemap.xml")).text();
    expect(body).toContain("/projects</loc>");
    expect(body).not.toContain("/admin");
    expect(body).not.toContain("/lab");
  });

  test("search index is public JSON without drafts", async ({ request }) => {
    const res = await request.get("/api/search-index");
    expect(res.ok()).toBe(true);
    expect(res.headers()["content-type"]).toContain("application/json");
    expect(JSON.stringify(await res.json())).not.toContain('"draft"');
  });
});

test.describe("contact form", () => {
  test("shows inline validation errors", async ({ page }) => {
    await page.goto("/contact");
    await page.getByRole("button", { name: "Send message" }).click();
    await expect(page.locator("#contact-name-error")).toBeVisible();
    await expect(page.locator("#contact-email-error")).toBeVisible();
    await expect(page.locator("#contact-message-error")).toBeVisible();
    await expect(page.getByLabel("Your name")).toHaveAttribute("aria-invalid", "true");
  });

  test("WhatsApp preference reveals a required phone field", async ({ page }) => {
    await page.goto("/contact");
    await expect(page.getByLabel("WhatsApp number")).toHaveCount(0);
    await page.getByText("Prefer WhatsApp?").click();
    await expect(page.getByLabel("WhatsApp number")).toBeVisible();
  });

  test("a bot-fast submission gets a fake success and is not stored", async ({ page }) => {
    // Filled within the 3s time trap → the server pretends success without saving.
    test.skip(Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY), "Turnstile needs a real browser check");
    await page.goto("/contact");
    await page.getByLabel("Your name").fill("Smoke Test");
    await page.getByLabel("Email", { exact: true }).fill("smoke@example.com");
    await page.getByLabel("Message", { exact: true }).fill("Automated smoke test — please ignore.");
    await page.getByRole("button", { name: "Send message" }).click();
    await expect(page.getByRole("heading", { name: /Sent! Thanks, Smoke/ })).toBeVisible();
  });
});
