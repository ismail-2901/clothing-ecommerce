import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("Admin Shell & Authorization Gate", () => {
  test("AdminLockScreen renders warm editorial auth layout, >=16px inputs, >=44px controls, zero overflow, and passes full-page axe", async ({
    page,
    context
  }) => {
    await context.addCookies([
      {
        name: "better-auth.session_token",
        value: "e2e-invalid-probe-token",
        domain: "127.0.0.1",
        path: "/"
      }
    ]);

    await page.goto("/admin");

    const heading = page.getByRole("heading", { level: 1, name: /admin authorization/i });
    await expect(heading).toBeVisible();

    const h1Styles = await heading.evaluate((el) => {
      const cs = getComputedStyle(el);
      return {
        fontSize: parseFloat(cs.fontSize),
        fontFamily: cs.fontFamily
      };
    });
    expect(h1Styles.fontSize).toBeGreaterThanOrEqual(28);
    expect(h1Styles.fontFamily.toLowerCase()).toContain("instrument");

    const emailInput = page.locator("#admin-email");
    const passwordInput = page.locator("#admin-password");
    for (const input of [emailInput, passwordInput]) {
      await expect(input).toBeVisible();
      const size = await input.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
      expect(size).toBeGreaterThanOrEqual(16);
      const box = await input.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.height).toBeGreaterThanOrEqual(44);
    }

    const toggleBtn = page.getByRole("button", { name: /show password/i });
    await expect(toggleBtn).toBeVisible();
    const toggleBox = await toggleBtn.boundingBox();
    expect(toggleBox!.width).toBeGreaterThanOrEqual(44);
    expect(toggleBox!.height).toBeGreaterThanOrEqual(44);

    await toggleBtn.click();
    await expect(passwordInput).toHaveAttribute("type", "text");
    await page.getByRole("button", { name: /hide password/i }).click();
    await expect(passwordInput).toHaveAttribute("type", "password");

    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(hasOverflow).toBe(false);

    const { violations } = await new AxeBuilder({ page }).analyze();
    const severe = violations.filter(
      (v) => v.impact === "serious" || v.impact === "critical"
    );
    expect(severe).toEqual([]);
  });

  test("unauthenticated admin page redirects to /login and APIs return 401", async ({
    page,
    request
  }) => {
    await page.goto("/admin/orders");
    await expect(page).toHaveURL(/\/login\?callbackUrl=%2Fadmin%2Forders/);

    for (const endpoint of [
      "/api/admin/products",
      "/api/admin/inventory",
      "/api/admin/notifications",
      "/api/admin/offers",
      "/api/admin/settings"
    ]) {
      const res = await request.get(endpoint);
      expect(res.status()).toBe(401);
    }
  });
});
