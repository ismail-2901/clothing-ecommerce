import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("Shop Catalog, URL Filters, Density & Search", () => {
  test("clamps invalid URL params and renders 4:5 cards without overflow or axe violations", async ({
    page
  }) => {
    await page.goto("/shop?page=-5&density=invalid&sort=bogus");

    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator("article a[href^='/products/']").first()).toBeVisible();

    const firstMedia = page.locator("[data-testid='product-card-media']").first();
    const box = await firstMedia.boundingBox();
    expect(box).not.toBeNull();
    expect(Math.abs(box!.width / box!.height - 0.8)).toBeLessThan(0.05);

    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(hasOverflow).toBe(false);

    const axeResults = await new AxeBuilder({ page }).include("main").analyze();
    expect(
      axeResults.violations.filter((v) => v.impact === "serious" || v.impact === "critical")
    ).toEqual([]);

    if (page.viewportSize() && page.viewportSize()!.width >= 1024) {
      await page.setViewportSize({ width: 1024, height: 900 });
      const overflow1024 = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(overflow1024).toBe(false);
    }
  });

  test("desktop sidebar filters update URL and sticky glass active chips can remove or clear all", async ({
    page,
    viewport
  }) => {
    test.skip(!viewport || viewport.width < 1024, "Desktop sidebar filter test runs at >= 1024px");

    await page.goto("/shop");

    const sidebar = page.getByRole("complementary", { name: /product filters/i });
    await expect(sidebar).toBeVisible();

    await sidebar.getByRole("button", { name: "Women", exact: true }).click();
    await expect(page).toHaveURL(/category=women/);

    const chipBar = page.getByRole("region", { name: /active filters/i });
    await expect(chipBar).toBeVisible();
    await expect(chipBar).toHaveClass(/glass/);

    const categoryChip = chipBar.getByRole("button", { name: /remove category/i });
    await expect(categoryChip).toBeVisible();
    const chipBox = await categoryChip.boundingBox();
    expect(chipBox).not.toBeNull();
    expect(chipBox!.height).toBeGreaterThanOrEqual(44);

    // Add a second filter (Size: M)
    await sidebar.getByRole("button", { name: "M", exact: true }).click();
    await expect(page).toHaveURL(/category=women/);
    await expect(page).toHaveURL(/size=M/);

    // Remove size chip individually
    await chipBar.getByRole("button", { name: /remove size/i }).click();
    await expect(page).not.toHaveURL(/size=M/);
    await expect(page).toHaveURL(/category=women/);

    // Clear all removes remaining chips
    const clearAllBtn = chipBar.getByRole("button", { name: /clear all/i });
    const clearBox = await clearAllBtn.boundingBox();
    expect(clearBox).not.toBeNull();
    expect(clearBox!.height).toBeGreaterThanOrEqual(44);
    await clearAllBtn.click();

    await expect(page).toHaveURL(/\/shop$/);
    await expect(chipBar).toHaveCount(0);
  });

  test("mobile filter Sheet opens from Filters button, passes axe, and applies filters", async ({
    page,
    viewport
  }) => {
    test.skip(!viewport || viewport.width >= 1024, "Mobile filter sheet test runs below lg (< 1024px)");

    await page.goto("/shop");

    const filtersBtn = page.getByRole("button", { name: /^filters/i });
    await expect(filtersBtn).toBeVisible();
    const btnBox = await filtersBtn.boundingBox();
    expect(btnBox).not.toBeNull();
    expect(btnBox!.height).toBeGreaterThanOrEqual(44);
    expect(btnBox!.width).toBeGreaterThanOrEqual(44);

    await filtersBtn.click();

    const sheet = page.locator("dialog.elaris-sheet[open]");
    await expect(sheet).toBeVisible();
    await expect(sheet).toHaveAttribute("data-side", "bottom");

    const sheetAxe = await new AxeBuilder({ page }).include("dialog.elaris-sheet").analyze();
    expect(
      sheetAxe.violations.filter((v) => v.impact === "serious" || v.impact === "critical")
    ).toEqual([]);

    await sheet.getByRole("button", { name: "Women", exact: true }).click();
    await sheet.getByRole("button", { name: "M", exact: true }).click();
    await sheet.getByRole("button", { name: /apply filters/i }).click();

    await expect(sheet).toHaveCount(0);
    await expect(page).toHaveURL(/category=women/);
    await expect(page).toHaveURL(/size=M/);
    await expect(page.getByRole("button", { name: /^filters/i })).toContainText("2");

    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(hasOverflow).toBe(false);
  });

  test("sort select, density segmented toggle, and Load More pagination persist across reload", async ({
    page
  }) => {
    await page.goto("/shop");

    const grid = page.locator("[data-testid='shop-product-grid']");
    await expect(grid).toBeVisible();
    await expect(grid).toHaveAttribute("data-density", "cozy");

    const initialCount = await grid.locator("article").count();
    expect(initialCount).toBeGreaterThan(0);

    if (page.viewportSize() && page.viewportSize()!.width >= 1024) {
      const cozyCols = await grid.evaluate(
        (el) => getComputedStyle(el).gridTemplateColumns.trim().split(/\s+/).length
      );
      expect(cozyCols).toBe(3);
    }

    // Toggle density to Compact via Segmented control
    const compactRadio = page.getByRole("radio", { name: "Compact" });
    await expect(compactRadio).toBeVisible();
    const compactBox = await compactRadio.boundingBox();
    expect(compactBox).not.toBeNull();
    expect(compactBox!.height).toBeGreaterThanOrEqual(44);

    await compactRadio.click();
    await expect(compactRadio).toHaveAttribute("aria-checked", "true");
    await expect(grid).toHaveAttribute("data-density", "compact");
    await expect(page).toHaveURL(/density=compact/);

    if (page.viewportSize() && page.viewportSize()!.width >= 1024) {
      const compactCols = await grid.evaluate(
        (el) => getComputedStyle(el).gridTemplateColumns.trim().split(/\s+/).length
      );
      expect(compactCols).toBe(4);
    }

    // Sort via Select dropdown
    const sortSelect = page.getByLabel("Sort products");
    await expect(sortSelect).toBeVisible();
    const sortFontSize = await sortSelect.evaluate((el) =>
      parseFloat(getComputedStyle(el).fontSize)
    );
    expect(sortFontSize).toBeGreaterThanOrEqual(16);

    await sortSelect.selectOption("price_asc");
    await expect(page).toHaveURL(/sort=price_asc/);

    // Load more appends unique products and updates URL ?page=2
    const loadMoreBtn = page.getByRole("button", { name: /load more/i });
    await expect(loadMoreBtn).toBeVisible();
    const loadMoreBox = await loadMoreBtn.boundingBox();
    expect(loadMoreBox).not.toBeNull();
    expect(loadMoreBox!.height).toBeGreaterThanOrEqual(44);

    const apiPromise = page.waitForResponse(
      (res) => res.url().includes("/api/products") && res.url().includes("page=2")
    );
    await loadMoreBtn.click();
    const apiRes = await apiPromise;
    expect(apiRes.ok()).toBe(true);

    await expect(page).toHaveURL(/page=2/);
    await expect
      .poll(async () => grid.locator("article").count(), { timeout: 5000 })
      .toBeGreaterThan(initialCount);

    const loadedCount = await grid.locator("article").count();
    const slugsAfterLoad = await grid.locator("article").evaluateAll((articles) =>
      articles.map((article) => article.querySelector("a[href^='/products/']")?.getAttribute("href"))
    );
    expect(new Set(slugsAfterLoad).size).toBe(slugsAfterLoad.length);

    // Reloading /shop?density=compact&sort=price_asc&page=2 keeps loaded count consistent
    await page.reload();
    await expect(grid).toHaveAttribute("data-density", "compact");
    expect(await grid.locator("article").count()).toBe(loadedCount);

    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(hasOverflow).toBe(false);
  });

  test("search page displays EmptyState with popular links, instant results, zero overflow, and clean axe", async ({
    page
  }) => {
    await page.goto("/search");

    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const searchInput = page.getByRole("searchbox", { name: /search products/i });
    await expect(searchInput).toBeVisible();
    const inputFontSize = await searchInput.evaluate((el) =>
      parseFloat(getComputedStyle(el).fontSize)
    );
    expect(inputFontSize).toBeGreaterThanOrEqual(16);

    // Initial EmptyState shows popular category links
    await expect(page.locator("main a[href='/shop?category=women']").first()).toBeVisible();
    await expect(page.locator("main a[href='/shop?category=men']").first()).toBeVisible();

    // Instant search updates results grid without full page reload (retry safely if WebKit hydrates mid-fill)
    await expect(async () => {
      const searchPromise = page.waitForResponse(
        (res) => res.url().includes("/api/products") && res.url().includes("q=linen"),
        { timeout: 4000 }
      );
      await searchInput.fill("");
      await searchInput.fill("linen");
      const searchRes = await searchPromise;
      expect(searchRes.ok()).toBe(true);
    }).toPass({ timeout: 12_000 });

    await expect(page).toHaveURL(/q=linen/);
    await expect(page.locator("main article a[href^='/products/']").first()).toBeVisible();

    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(hasOverflow).toBe(false);

    const axeResults = await new AxeBuilder({ page }).include("main").analyze();
    expect(
      axeResults.violations.filter((v) => v.impact === "serious" || v.impact === "critical")
    ).toEqual([]);

    if (page.viewportSize() && page.viewportSize()!.width >= 1024) {
      await page.setViewportSize({ width: 1024, height: 900 });
      const overflow1024 = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(overflow1024).toBe(false);
    }
  });

  test("switching back to Cozy from ?density=compact persists across chip removal and sidebar filter navigation", async ({
    page,
    viewport
  }) => {
    test.skip(!viewport || viewport.width < 1024, "Desktop sidebar + chip reset test runs at >= 1024px");

    await page.goto("/shop?category=women&density=compact");
    const grid = page.locator("[data-testid='shop-product-grid']");
    await expect(grid).toHaveAttribute("data-density", "compact");

    // Reset back to Cozy (removes ?density via replaceState)
    const cozyRadio = page.getByRole("radio", { name: "Cozy" });
    await cozyRadio.click();
    await expect(cozyRadio).toHaveAttribute("aria-checked", "true");
    await expect(grid).toHaveAttribute("data-density", "cozy");
    await expect(page).not.toHaveURL(/density=compact/);

    // Toggle a sidebar filter (Size: M) — must stay Cozy, not revert to density=compact
    const sidebar = page.getByRole("complementary", { name: /product filters/i });
    await sidebar.getByRole("button", { name: "M", exact: true }).click();
    await expect(page).toHaveURL(/size=M/);
    await expect(page).not.toHaveURL(/density=compact/);
    await expect(grid).toHaveAttribute("data-density", "cozy");

    // Remove category chip — must still stay Cozy
    const chipBar = page.getByRole("region", { name: /active filters/i });
    await chipBar.getByRole("button", { name: /remove category/i }).click();
    await expect(page).not.toHaveURL(/category=women/);
    await expect(page).toHaveURL(/size=M/);
    await expect(page).not.toHaveURL(/density=compact/);
    await expect(grid).toHaveAttribute("data-density", "cozy");
  });

  test("navigating to /search?q=... via CommandPalette updates already-mounted SearchExperience", async ({
    page
  }) => {
    await page.goto("/search?q=linen");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("linen");

    const searchTrigger = page
      .locator("header")
      .getByRole("button", { name: /open search/i })
      .filter({ visible: true })
      .first();
    await expect(searchTrigger).toBeVisible();
    await expect(async () => {
      await searchTrigger.click();
      await expect(page.getByRole("dialog", { name: /search elaris/i })).toBeVisible({
        timeout: 1500
      });
    }).toPass({ timeout: 10_000 });

    const dialog = page.getByRole("dialog", { name: /search elaris/i });
    const paletteInput = dialog.getByRole("combobox");
    await paletteInput.fill("dress");
    await paletteInput.press("Enter");

    await expect(page).toHaveURL(/\/search\?q=dress/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("dress");
    await expect(page.getByRole("searchbox", { name: /search products/i })).toHaveValue("dress");
  });
});
