import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("Storefront Shell, Command Palette & Mobile Tab Bar", () => {
  test("desktop command palette opens via shortcut, loads suggestions, ignores / in inputs, and restores focus", async ({
    page,
    viewport
  }) => {
    test.skip(!viewport || viewport.width < 1024, "Desktop command palette test runs at >= 1024px");

    await page.goto("/");

    // Focusing an editable input must ignore plain "/" while allowing Ctrl/Meta+K
    const newsletterInput = page.locator("footer input[type='email']");
    await expect(newsletterInput).toBeVisible();
    await newsletterInput.focus();
    await page.keyboard.press("/");
    await expect(page.getByRole("dialog", { name: /search elaris/i })).toHaveCount(0);

    // Focus the desktop search trigger so focus restoration can be verified
    const searchTrigger = page.getByRole("button", { name: /open search/i });
    await expect(searchTrigger).toBeVisible();
    await searchTrigger.focus();
    await expect(searchTrigger).toBeFocused();

    // Open with Ctrl+K / Cmd+K
    await page.keyboard.press("ControlOrMeta+k");
    const dialog = page.getByRole("dialog", { name: /search elaris/i });
    await expect(dialog).toBeVisible();

    const searchInput = dialog.getByRole("combobox");
    await expect(searchInput).toBeFocused();

    const suggestPromise = page.waitForResponse(
      (res) => res.url().includes("/api/search/suggest") && res.url().includes("q=shawl")
    );
    await searchInput.fill("shawl");
    const suggestRes = await suggestPromise;
    expect(suggestRes.ok()).toBe(true);
    const data = (await suggestRes.json()) as { suggestions: Array<{ name: string }> };

    if (data.suggestions.length > 0) {
      await expect(dialog.getByRole("option").first()).toBeVisible();
      await expect(dialog.getByRole("option").first()).toContainText(
        new RegExp(data.suggestions[0].name.slice(0, 8), "i")
      );
    } else {
      await expect(dialog.getByRole("link", { name: /search all products/i })).toBeVisible();
    }

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(searchTrigger).toBeFocused();
  });

  test("desktop mega-menu opens on Women hover/click/keyboard and closes on Escape", async ({
    page,
    viewport
  }) => {
    test.skip(!viewport || viewport.width < 1024, "Desktop mega-menu test runs at >= 1024px");

    await page.goto("/");

    const womenBtn = page.getByRole("button", { name: "Women", exact: true });
    await expect(womenBtn).toBeVisible();
    await womenBtn.click();

    const megaPanel = page.getByRole("region", { name: /women collection menu/i });
    await expect(megaPanel).toBeVisible();
    await expect(megaPanel.getByRole("link", { name: /view all women/i })).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(megaPanel).toBeHidden();
    await expect(womenBtn).toBeFocused();

    // Keyboard ArrowDown opens Men mega-menu, focuses first link, and Escape returns focus to trigger
    const menBtn = page.getByRole("button", { name: "Men", exact: true });
    await menBtn.focus();
    await page.keyboard.press("ArrowDown");
    const menPanel = page.getByRole("region", { name: /men collection menu/i });
    await expect(menPanel).toBeVisible();
    await expect(menPanel.getByRole("link", { name: /view all men/i })).toBeFocused();

    await page.keyboard.press("Escape");
    await expect(menPanel).toBeHidden();
    await expect(menBtn).toBeFocused();

    // Enter toggles cleanly after keyboard open/close without hover-guard interference
    await page.keyboard.press("Enter");
    await expect(menPanel).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(menPanel).toBeHidden();
  });

  test("mobile tab bar displays 5 touch-ready items on / and /shop and hides on PDP and /checkout", async ({
    page,
    viewport
  }) => {
    test.skip(!viewport || viewport.width >= 1024, "Mobile tab bar renders only below lg (< 1024px)");

    await page.goto("/");
    const tabBar = page.getByRole("navigation", { name: "Mobile bottom navigation" });
    await expect(tabBar).toBeVisible();

    const items = [
      tabBar.getByRole("link", { name: "Home" }),
      tabBar.getByRole("link", { name: "Shop" }),
      tabBar.getByRole("button", { name: "Search" }),
      tabBar.getByRole("button", { name: /Bag/i }),
      tabBar.getByRole("link", { name: "Account" })
    ];

    for (const item of items) {
      await expect(item).toBeVisible();
      const box = await item.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.height).toBeGreaterThanOrEqual(44);
      expect(box!.width).toBeGreaterThanOrEqual(44);
    }

    // Search tab opens CommandPalette
    await tabBar.getByRole("button", { name: "Search" }).click();
    const dialog = page.getByRole("dialog", { name: /search elaris/i });
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();

    // Bag tab opens CartDrawer
    await tabBar.getByRole("button", { name: /Bag/i }).click();
    const bagDialog = page.getByRole("dialog", { name: /your shopping bag/i });
    await expect(bagDialog).toBeVisible();
    await expect(bagDialog).not.toHaveClass(/translate-x-full/);
    await page.keyboard.press("Escape");
    await expect(async () => {
      const hidden = await bagDialog.isHidden().catch(() => true);
      const cls = hidden ? "" : ((await bagDialog.getAttribute("class")) ?? "");
      expect(hidden || cls.includes("translate-x-full")).toBe(true);
    }).toPass({ timeout: 5000 });

    // Footer legal links clear fixed MobileTabBar when scrolled to bottom
    await page.evaluate(() =>
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" })
    );
    const tabBarBox = await tabBar.boundingBox();
    expect(tabBarBox).not.toBeNull();
    for (const legalName of ["Privacy Policy", "Terms of Service", "Shipping & Delivery"]) {
      const link = page.locator("footer").getByRole("link", { name: legalName });
      await expect(link).toBeVisible();
      await expect(async () => {
        const linkBox = await link.boundingBox();
        expect(linkBox).not.toBeNull();
        expect(linkBox!.y + linkBox!.height).toBeLessThanOrEqual(tabBarBox!.y);
      }).toPass({ timeout: 3000 });
    }

    // Visible on /shop and discover live product slug dynamically
    await page.goto("/shop");
    await expect(tabBar).toBeVisible();
    const firstProductHref = await page
      .locator('a[href^="/products/"]')
      .first()
      .getAttribute("href");
    expect(firstProductHref).toBeTruthy();

    // Hidden on /products/*
    await page.goto(firstProductHref!);
    await expect(tabBar).toHaveCount(0);

    // Hidden on /checkout
    await page.goto("/checkout");
    await expect(tabBar).toHaveCount(0);
  });

  test("zero horizontal overflow and zero serious/critical axe violations on storefront chrome", async ({
    page,
    viewport
  }) => {
    await page.goto("/");

    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(hasOverflow).toBe(false);

    const includeSelectors = [
      '[aria-label="Store announcements"]',
      "header",
      "footer"
    ];
    if (viewport && viewport.width < 1024) {
      includeSelectors.push('nav[aria-label="Mobile bottom navigation"]');
    }

    let builder = new AxeBuilder({ page });
    for (const selector of includeSelectors) {
      builder = builder.include(selector);
    }

    const axeResults = await builder.analyze();
    expect(
      axeResults.violations.filter((v) => v.impact === "serious" || v.impact === "critical")
    ).toEqual([]);

    // Announcement bar touch targets remain unclipped (>= 44px) on tablet & desktop viewports
    if (viewport && viewport.width >= 768) {
      const annRegion = page.getByRole("region", { name: "Store announcements" });
      const annBox = await annRegion.boundingBox();
      expect(annBox).not.toBeNull();
      expect(annBox!.height).toBeGreaterThanOrEqual(44);

      for (const control of [
        annRegion.getByRole("button", { name: "Previous announcement" }),
        annRegion.getByRole("button", { name: "Next announcement" }),
        annRegion.getByRole("link", { name: "Track Order" }),
        annRegion.getByRole("link", { name: "Client Services" })
      ]) {
        const box = await control.boundingBox();
        expect(box).not.toBeNull();
        expect(box!.height).toBeGreaterThanOrEqual(44);
        expect(box!.width).toBeGreaterThanOrEqual(44);
      }
    }
  });
});
