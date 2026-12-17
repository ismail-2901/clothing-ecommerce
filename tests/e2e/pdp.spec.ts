import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

async function discoverProductHrefs(page: Page, minCount = 2): Promise<string[]> {
  await page.goto("/shop");
  const links = page.locator("main a[href^='/products/']");
  await expect(links.first()).toBeVisible();
  const hrefs = await links.evaluateAll((els) =>
    Array.from(
      new Set(
        els
          .map((el) => el.getAttribute("href"))
          .filter((href): href is string => Boolean(href && href.startsWith("/products/")))
      )
    )
  );
  expect(hrefs.length).toBeGreaterThanOrEqual(minCount);
  return hrefs;
}

test.describe("Product Detail Page (Modular Editorial PDP)", () => {
  test("renders gallery, buy box, variant selection, zero overflow, and passes axe", async ({
    page
  }) => {
    const [firstHref] = await discoverProductHrefs(page, 1);
    await page.goto(firstHref);

    // Editorial serif H1 >= 28px and Breadcrumbs
    const h1 = page.getByRole("heading", { level: 1 });
    await expect(h1).toBeVisible();
    const h1Size = await h1.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    expect(h1Size).toBeGreaterThanOrEqual(28);

    await expect(page.getByRole("navigation", { name: "Breadcrumb" })).toBeVisible();

    // Primary gallery frame on solid surface with priority hero image
    const galleryStage = page.locator("[data-testid='pdp-gallery-stage']");
    await expect(galleryStage).toBeVisible();
    const primaryImg = galleryStage.locator("img").first();
    await expect(primaryImg).toBeVisible();
    await expect(primaryImg).toHaveAttribute("fetchpriority", "high");

    // Stock badge + Price visible in buy box
    const buyBox = page.locator("[data-testid='pdp-buy-box']");
    await expect(buyBox).toBeVisible();
    const stockStatus = buyBox.locator("[data-testid='pdp-stock-status']");
    await expect(stockStatus).toBeVisible();

    // Size chip touch targets >= 44px and interactive selection
    const sizeGroup = buyBox.getByRole("group", { name: /select size/i });
    if (await sizeGroup.isVisible().catch(() => false)) {
      const enabledSizes = sizeGroup.locator("button:not([disabled])");
      const enabledCount = await enabledSizes.count();
      expect(enabledCount).toBeGreaterThan(0);

      const firstSizeBox = await enabledSizes.first().boundingBox();
      expect(firstSizeBox).not.toBeNull();
      expect(firstSizeBox!.height).toBeGreaterThanOrEqual(44);

      if (enabledCount > 1) {
        const targetSize = enabledSizes.nth(1);
        await targetSize.click();
        await expect(targetSize).toHaveAttribute("aria-pressed", "true");
      }
    }

    // Color swatch touch targets >= 44x44px and interactive selection
    const colorGroup = buyBox.getByRole("group", { name: /select color/i });
    if (await colorGroup.isVisible().catch(() => false)) {
      const colorBtns = colorGroup.locator("button");
      const colorCount = await colorBtns.count();
      expect(colorCount).toBeGreaterThan(0);

      const firstColorBox = await colorBtns.first().boundingBox();
      expect(firstColorBox).not.toBeNull();
      expect(firstColorBox!.width).toBeGreaterThanOrEqual(44);
      expect(firstColorBox!.height).toBeGreaterThanOrEqual(44);

      if (colorCount > 1) {
        const secondColor = colorBtns.nth(1);
        await secondColor.click();
        await expect(secondColor).toHaveAttribute("aria-pressed", "true");
        await expect(stockStatus).toBeVisible();
      }
    }

    // Zero horizontal overflow
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(hasOverflow).toBe(false);

    if (page.viewportSize() && page.viewportSize()!.width >= 1024) {
      await page.setViewportSize({ width: 1024, height: 900 });
      const overflow1024 = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(overflow1024).toBe(false);
    }

    // Axe accessibility check scoped to main
    const axeResults = await new AxeBuilder({ page }).include("main").analyze();
    expect(
      axeResults.violations.filter((v) => v.impact === "serious" || v.impact === "critical")
    ).toEqual([]);
  });

  test("opens Size Guide Sheet, toggles Inches/CM, passes axe, and closes cleanly", async ({
    page,
    viewport
  }) => {
    const [firstHref] = await discoverProductHrefs(page, 1);
    await page.goto(firstHref);

    const sizeGuideBtn = page.getByRole("button", { name: /size guide/i }).first();
    await expect(sizeGuideBtn).toBeVisible();
    const btnBox = await sizeGuideBtn.boundingBox();
    expect(btnBox).not.toBeNull();
    expect(btnBox!.height).toBeGreaterThanOrEqual(44);

    await sizeGuideBtn.click();

    const sheet = page.locator("dialog.elaris-sheet[open]");
    await expect(sheet).toBeVisible();

    if (viewport && viewport.width < 768) {
      await expect(sheet).toHaveAttribute("data-side", "bottom");
    } else if (viewport && viewport.width >= 768) {
      await expect(sheet).toHaveAttribute("data-side", "right");
    }

    // Toggle unit from Inches to CM
    const cmRadio = sheet.getByRole("radio", { name: "CM" });
    await expect(cmRadio).toBeVisible();
    await cmRadio.click();
    await expect(cmRadio).toHaveAttribute("aria-checked", "true");
    await expect(sheet).toContainText("86–91");

    const sheetAxe = await new AxeBuilder({ page }).include("dialog.elaris-sheet").analyze();
    expect(
      sheetAxe.violations.filter((v) => v.impact === "serious" || v.impact === "critical")
    ).toEqual([]);

    await sheet.getByRole("button", { name: "Close" }).click();
    await expect(sheet).toHaveCount(0);
  });

  test("opens gallery zoom lightbox Dialog, passes axe, and closes on Escape", async ({
    page
  }) => {
    const [firstHref] = await discoverProductHrefs(page, 1);
    await page.goto(firstHref);

    const expandBtn = page.getByRole("button", { name: /open full-size image/i });
    await expect(expandBtn).toBeVisible();
    const expandBox = await expandBtn.boundingBox();
    expect(expandBox).not.toBeNull();
    expect(expandBox!.width).toBeGreaterThanOrEqual(44);
    expect(expandBox!.height).toBeGreaterThanOrEqual(44);

    await expandBtn.click();

    const dialog = page.locator("dialog.elaris-dialog[open]");
    await expect(dialog).toBeVisible();
    await expect(dialog.locator("img").first()).toBeVisible();

    const dialogAxe = await new AxeBuilder({ page }).include("dialog.elaris-dialog").analyze();
    expect(
      dialogAxe.violations.filter((v) => v.impact === "serious" || v.impact === "critical")
    ).toEqual([]);

    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
  });

  test("shows sticky mobile Add-to-Bag bar while hiding MobileTabBar, and Add to Bag opens drawer & toast", async ({
    page,
    viewport
  }) => {
    const [firstHref] = await discoverProductHrefs(page, 1);
    await page.goto(firstHref);

    const mobileBar = page.locator("[data-testid='pdp-mobile-bar']");
    const mobileTabBar = page.getByRole("navigation", { name: "Mobile bottom navigation" });

    // MobileTabBar is never rendered on PDP
    await expect(mobileTabBar).toHaveCount(0);

    if (viewport && viewport.width < 1024) {
      await expect(mobileBar).toBeVisible();
      await expect(mobileBar).toHaveClass(/glass-strong/);
      const mobileAddBtn = mobileBar.getByRole("button", { name: /add to bag/i });
      await expect(mobileAddBtn).toBeVisible();
      const addBox = await mobileAddBtn.boundingBox();
      expect(addBox).not.toBeNull();
      expect(addBox!.height).toBeGreaterThanOrEqual(44);

      if (await mobileAddBtn.isEnabled()) {
        await mobileAddBtn.click();
      }
    } else {
      await expect(mobileBar).toBeHidden();
      const buyBox = page.locator("[data-testid='pdp-buy-box']");
      const desktopAddBtn = buyBox.getByRole("button", { name: /add to bag/i });
      await expect(desktopAddBtn).toBeVisible();
      if (await desktopAddBtn.isEnabled()) {
        await desktopAddBtn.click();
      }
    }

    const notifications = page.getByRole("region", { name: "Notifications" });
    await expect(
      notifications.getByRole("status").filter({ hasText: /added to bag/i })
    ).toBeVisible();

    const bagDrawer = page.getByRole("dialog", { name: /your shopping bag/i });
    await expect(bagDrawer).toBeVisible();
  });

  test("switches product detail tabs and renders Recently Viewed on second product visit", async ({
    page
  }) => {
    const [firstHref, secondHref] = await discoverProductHrefs(page, 2);

    // Visit first product
    await page.goto(firstHref);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    // Switch across Details, Delivery & Returns, and Reviews tabs
    const deliveryTab = page.getByRole("tab", { name: /delivery & returns/i });
    await expect(deliveryTab).toBeVisible();
    await deliveryTab.click();
    await expect(deliveryTab).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("tabpanel")).toContainText(/dhaka/i);

    const reviewsTab = page.getByRole("tab", { name: /reviews/i });
    await reviewsTab.click();
    await expect(reviewsTab).toHaveAttribute("aria-selected", "true");

    // Wait briefly so localStorage pushRecentlyViewed commits cleanly
    await expect
      .poll(async () =>
        page.evaluate(() => window.localStorage.getItem("elaris-recently-viewed"))
      )
      .toContain(firstHref.replace("/products/", ""));

    // Visit second distinct product — Recently Viewed should list first product and exclude second
    await page.goto(secondHref);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    const recentlyViewed = page.locator("[data-testid='recently-viewed-section']");
    await expect(recentlyViewed).toBeVisible();
    await expect(recentlyViewed.locator(`a[href="${firstHref}"]`)).toBeVisible();
    await expect(recentlyViewed.locator(`a[href="${secondHref}"]`)).toHaveCount(0);
  });
});
