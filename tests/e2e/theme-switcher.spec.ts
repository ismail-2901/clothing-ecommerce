import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

test.use({ colorScheme: "dark" });

async function expectNoSevereAxe(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  const severe = violations.filter(
    (v) => v.impact === "serious" || v.impact === "critical"
  );
  expect(severe).toEqual([]);
}

async function discoverProductHref(page: Page): Promise<string> {
  await page.goto("/shop");
  const href = await page.locator("main a[href^='/products/']").first().getAttribute("href");
  expect(href).toBeTruthy();
  return href!;
}

test.describe("Live Storefront Theme Switching", () => {
  test("OS dark mode applies data-theme='dark' immediately with zero severe axe violations on core routes", async ({
    page
  }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    const bodyBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(bodyBg).toBe("rgb(16, 14, 12)");

    const productHref = await discoverProductHref(page);
    const routes = ["/", "/shop", productHref, "/cart", "/checkout", "/login"];

    for (const route of routes) {
      await page.goto(route);
      await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
      const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
      expect(bg).toBe("rgb(16, 14, 12)");
      await expectNoSevereAxe(page);
    }
  });

  test("switching theme to Light persists across reload without dark flash", async ({
    page,
    viewport
  }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    if (viewport && viewport.width >= 1024) {
      await page.getByRole("button", { name: "Theme options" }).click();
      const lightBtn = page
        .getByRole("dialog", { name: "Theme settings" })
        .getByRole("radio", { name: "Light" });
      await expect(lightBtn).toBeVisible();
      await lightBtn.click();
    } else {
      await page.getByRole("button", { name: /Theme: Auto \(switch to Light\)/i }).click();
    }

    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    const stored = await page.evaluate(() => window.localStorage.getItem("elaris-theme"));
    expect(stored).toBe("light");

    const lightBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(lightBg).toBe("rgb(246, 242, 236)");

    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    const reloadedBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(reloadedBg).toBe("rgb(246, 242, 236)");
  });

  test("/admin inherits dark mode with zero severe axe violations", async ({
    page,
    context
  }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    // Pass Layer 1 cookie-presence check in middleware with a non-valid token so
    // Layer 2 in AdminLayout runs, rejects unauthorized access, and renders AdminLockScreen
    // inheriting the active dark theme.
    await context.addCookies([
      {
        name: "better-auth.session_token",
        value: "e2e-invalid-probe-token",
        domain: "127.0.0.1",
        path: "/"
      }
    ]);

    await page.goto("/admin");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    const adminBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(adminBg).toBe("rgb(16, 14, 12)");
    const adminColorScheme = await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme);
    expect(adminColorScheme).toBe("dark");
    await expect(page.locator('[data-theme="light"]')).toHaveCount(0);
    await expectNoSevereAxe(page);
  });
});
