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

  test("unmigrated /admin stays pinned to light scope even when storefront is in dark mode", async ({
    page,
    context
  }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    // Pass Layer 1 cookie-presence check in middleware with a non-valid token so
    // Layer 2 in AdminLayout runs, rejects unauthorized access, and renders AdminLockScreen
    // inside the pinned data-theme="light" scope.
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
    const adminScope = page.locator('[data-theme="light"]').first();
    await expect(adminScope).toBeVisible();
    const adminBg = await adminScope.evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(adminBg).toBe("rgb(246, 242, 236)");
    const adminColorScheme = await adminScope.evaluate((el) => getComputedStyle(el).colorScheme);
    expect(adminColorScheme).toBe("light");

    // Verify Tailwind dark: variant does not leak inside the pinned light subtree
    const leakedDarkColor = await adminScope.evaluate((el) => {
      const probe = document.createElement("div");
      probe.className = "dark:bg-zinc-800";
      el.appendChild(probe);
      const bg = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return bg;
    });
    expect(leakedDarkColor).toBe("rgba(0, 0, 0, 0)");
  });
});
