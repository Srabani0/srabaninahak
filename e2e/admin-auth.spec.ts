import { expect, test } from "@playwright/test";

const email = process.env.ADMIN_EMAIL ?? "";
const password = process.env.ADMIN_PASSWORD ?? "";

test.describe("admin auth", () => {
  test("unauthenticated /admin/* redirects to /admin login", async ({ page }) => {
    const res = await page.goto("/admin/account");
    expect(page.url()).toMatch(/\/admin\?next=%2Fadmin%2Faccount$/);
    expect(res?.headers()["x-robots-tag"]).toContain("noindex");
    await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });

  test("wrong password shows a generic error", async ({ page }) => {
    await page.goto("/admin");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password", { exact: true }).fill("definitely-wrong-password");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.locator("#login-error")).toHaveText("Invalid email or password");
    await expect(page).toHaveURL(/\/admin$/);
  });

  test("show/hide password toggle", async ({ page }) => {
    await page.goto("/admin");
    const field = page.getByLabel("Password", { exact: true });
    await expect(field).toHaveAttribute("type", "password");
    await page.getByRole("button", { name: "Show password" }).click();
    await expect(field).toHaveAttribute("type", "text");
  });

  test("login → dashboard → logout, and /admin redirects when signed in", async ({ page, context }) => {
    test.skip(!email || !password, "ADMIN_EMAIL / ADMIN_PASSWORD not set");
    await page.goto("/admin?next=%2Fadmin%2Faccount");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password", { exact: true }).fill(password);
    await page.getByLabel("Remember me for 7 days").check();
    await page.getByRole("button", { name: "Sign in" }).click();

    await expect(page).toHaveURL(/\/admin\/account$/);
    const cookie = (await context.cookies()).find((c) => c.name === "sp_admin_session");
    expect(cookie?.httpOnly).toBe(true);
    expect(cookie?.sameSite).toBe("Lax");
    expect(cookie?.expires).toBeGreaterThan(Date.now() / 1000 + 6 * 86400);

    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/dashboard$/);
    await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();

    await page.getByRole("button", { name: "Log out" }).click();
    await expect(page).toHaveURL(/\/admin$/);
    await page.goto("/admin/dashboard");
    await expect(page).toHaveURL(/\/admin\?next=/);
  });

  test("open-redirect via ?next is blocked", async ({ page }) => {
    test.skip(!email || !password, "ADMIN_EMAIL / ADMIN_PASSWORD not set");
    await page.goto("/admin?next=https%3A%2F%2Fevil.example");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password", { exact: true }).fill(password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/admin\/dashboard$/);
  });
});
