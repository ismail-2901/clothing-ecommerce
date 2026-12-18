import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("Product Card & Quick-Add Sheet", () => {
  test("renders 4:5 image frame on solid surface and toggles wishlist aria-pressed with 44px target", async ({
    page
  }) => {
    await page.goto("/");

    const newInSection = page
      .locator("section[aria-labelledby='home-new-in-heading']")
      .filter({ visible: true })
      .first();
    await expect(newInSection).toBeVisible();

    const firstCard = newInSection.locator("article").first();
    await expect(firstCard).toBeVisible();

    // 4:5 image frame check (~0.8 aspect ratio)
    const imageFrame = firstCard.locator("[data-testid='product-card-media']").first();
    await expect(imageFrame).toBeVisible();
    const frameBox = await imageFrame.boundingBox();
    expect(frameBox).not.toBeNull();
    expect(Math.abs(frameBox!.width / frameBox!.height - 0.8)).toBeLessThan(0.05);

    // Wishlist button >= 44x44px and toggles aria-pressed without navigating
    const wishlistBtn = firstCard.getByRole("button", { name: /wishlist/i });
    await expect(wishlistBtn).toBeVisible();
    const wishBox = await wishlistBtn.boundingBox();
    expect(wishBox).not.toBeNull();
    expect(wishBox!.width).toBeGreaterThanOrEqual(44);
    expect(wishBox!.height).toBeGreaterThanOrEqual(44);

    await expect(wishlistBtn).toHaveAttribute("aria-pressed", "false");
    await wishlistBtn.click();
    await expect(wishlistBtn).toHaveAttribute("aria-pressed", "true");
    await expect(page).toHaveURL(/\/$/);

    await wishlistBtn.click();
    await expect(wishlistBtn).toHaveAttribute("aria-pressed", "false");
  });

  test("desktop hover quick-add increments bag count and shows success toast", async ({
    page,
    viewport
  }) => {
    test.skip(!viewport || viewport.width < 1024, "Desktop quick-add bar renders at >= 1024px");

    await page.goto("/");

    const newInSection = page
      .locator("section[aria-labelledby='home-new-in-heading']")
      .filter({ visible: true })
      .first();
    const cardWithSizes = newInSection
      .locator("article")
      .filter({ has: page.locator("[data-testid='quick-add-desktop'] button:not([disabled])") })
      .first();
    await expect(cardWithSizes).toBeVisible();
    await cardWithSizes.scrollIntoViewIfNeeded();
    await cardWithSizes.hover();

    const quickAddBar = cardWithSizes.locator("[data-testid='quick-add-desktop']");
    await expect(quickAddBar).toBeVisible();

    const firstSizeBtn = quickAddBar.locator("button:not([disabled])").first();
    await expect(firstSizeBtn).toBeVisible();
    const sizeBox = await firstSizeBtn.boundingBox();
    expect(sizeBox).not.toBeNull();
    expect(sizeBox!.width).toBeGreaterThanOrEqual(44);
    expect(sizeBox!.height).toBeGreaterThanOrEqual(44);

    await firstSizeBtn.click();

    const notifications = page.getByRole("region", { name: "Notifications" });
    await expect(
      notifications.getByRole("status").filter({ hasText: /added to bag/i })
    ).toBeVisible();

    // Close drawer if opened so header bag badge is directly verified
    const bagDrawer = page.getByRole("dialog", { name: /your shopping bag/i });
    if (await bagDrawer.isVisible().catch(() => false)) {
      await page.keyboard.press("Escape");
    }

    const headerBagBtn = page.locator("header").getByRole("button", { name: /Bag \(1 items?\)/i });
    await expect(headerBagBtn).toBeVisible();
  });

  test("mobile quick-add opens Sheet, selects size, adds to bag, and passes axe", async ({
    page,
    viewport
  }) => {
    test.skip(!viewport || viewport.width >= 1024, "Mobile quick-add sheet runs below lg (< 1024px)");

    await page.goto("/");

    const newInSection = page
      .locator("section[aria-labelledby='home-new-in-heading']")
      .filter({ visible: true })
      .first();
    const cardWithTrigger = newInSection
      .locator("article")
      .filter({ has: page.getByRole("button", { name: /^Quick add /i }) })
      .first();
    await expect(cardWithTrigger).toBeVisible();
    await cardWithTrigger.scrollIntoViewIfNeeded();

    const triggerBtn = cardWithTrigger.getByRole("button", { name: /^Quick add /i });
    await expect(triggerBtn).toBeVisible();
    const triggerBox = await triggerBtn.boundingBox();
    expect(triggerBox).not.toBeNull();
    expect(triggerBox!.width).toBeGreaterThanOrEqual(44);
    expect(triggerBox!.height).toBeGreaterThanOrEqual(44);

    await triggerBtn.click();

    const sheet = page
      .locator("dialog.elaris-sheet[open]")
      .filter({ hasNot: page.getByRole("heading", { name: /your shopping bag/i }) });
    await expect(sheet).toBeVisible();

    // Select an available size chip inside the Sheet
    const sizeGroup = sheet.getByRole("group", { name: /select size/i });
    const sizeBtn = sizeGroup.locator("button:not([disabled])").first();
    await expect(sizeBtn).toBeVisible();
    const chipBox = await sizeBtn.boundingBox();
    expect(chipBox).not.toBeNull();
    expect(chipBox!.height).toBeGreaterThanOrEqual(44);
    await sizeBtn.click();
    await expect(sizeBtn).toHaveAttribute("aria-pressed", "true");

    // Axe accessibility check on open QuickAddSheet
    const sheetAxe = await new AxeBuilder({ page }).include("dialog.elaris-sheet").analyze();
    expect(
      sheetAxe.violations.filter((v) => v.impact === "serious" || v.impact === "critical")
    ).toEqual([]);

    // Add to bag from Sheet
    const addToBagBtn = sheet.getByRole("button", { name: /add to bag/i });
    await expect(addToBagBtn).toBeEnabled();
    await addToBagBtn.click();

    await expect(sheet).toHaveCount(0);

    const notifications = page.getByRole("region", { name: "Notifications" });
    await expect(
      notifications.getByRole("status").filter({ hasText: /added to bag/i })
    ).toBeVisible();

    // Close drawer if opened so MobileTabBar bag count is verified
    const bagDrawer = page.getByRole("dialog", { name: /your shopping bag/i });
    if (await bagDrawer.isVisible().catch(() => false)) {
      await page.keyboard.press("Escape");
    }

    const mobileTabBar = page.getByRole("navigation", { name: "Mobile bottom navigation" });
    await expect(mobileTabBar.getByRole("button", { name: /Bag \(1 items?\)/i })).toBeVisible();
  });

  test("zero horizontal overflow and zero serious/critical axe violations on product rail", async ({
    page
  }) => {
    await page.goto("/");

    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(hasOverflow).toBe(false);

    const axeResults = await new AxeBuilder({ page })
      .include("section[aria-labelledby='home-new-in-heading']")
      .analyze();
    expect(
      axeResults.violations.filter((v) => v.impact === "serious" || v.impact === "critical")
    ).toEqual([]);
  });
});
