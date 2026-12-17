import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

type ApiVariant = {
  id: string;
  sku: string;
  color: string;
  size: string;
  price: number;
  compareAtPrice?: number;
  stock: number;
};

type ApiProduct = {
  slug: string;
  name: string;
  variants: ApiVariant[];
};

function expectedStockLabel(stock: number): string {
  if (stock <= 0) return "Out of stock";
  if (stock <= 4) return `Only ${stock} left`;
  return "In stock";
}

function formatBdtMinor(amountMinor: number): string {
  return `BDT ${Math.round(amountMinor / 100).toLocaleString("en-US")}`;
}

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

async function discoverMultiVariantProduct(page: Page): Promise<{
  product: ApiProduct;
  defaultVariant: ApiVariant;
  alternateVariant: ApiVariant;
}> {
  const res = await page.request.get("/api/products?per_page=50");
  expect(res.ok()).toBe(true);
  const data = (await res.json()) as { products?: ApiProduct[] };
  const products = data.products ?? [];

  type Candidate = {
    product: ApiProduct;
    defaultVariant: ApiVariant;
    alternateVariant: ApiVariant;
    score: number;
  };

  let best: Candidate | null = null;

  for (const product of products) {
    const defaultVariant = product.variants.find((v) => v.stock > 0) ?? product.variants[0];
    if (!defaultVariant) continue;

    for (const candidate of product.variants) {
      const sameColor =
        candidate.color.trim().toLowerCase() === defaultVariant.color.trim().toLowerCase();
      const sameSize =
        candidate.size.trim().toLowerCase() === defaultVariant.size.trim().toLowerCase();
      if (sameColor && sameSize) continue;

      // Reachable via UI: either in-stock variant, or first variant of an entirely out-of-stock color
      const variantsOfColor = product.variants.filter(
        (v) => v.color.trim().toLowerCase() === candidate.color.trim().toLowerCase()
      );
      const isOosColorDefault =
        !sameColor &&
        variantsOfColor.every((v) => v.stock <= 0) &&
        variantsOfColor[0]?.id === candidate.id;
      const isSelectable = candidate.stock > 0 || isOosColorDefault;
      if (!isSelectable) continue;

      let score = 1;
      if (candidate.price !== defaultVariant.price) score += 8;
      if (expectedStockLabel(candidate.stock) !== expectedStockLabel(defaultVariant.stock)) {
        score += 4;
      }
      if (!sameColor) score += 2;
      if (!sameSize && candidate.stock > 0) score += 2;

      if (!best || score > best.score) {
        best = { product, defaultVariant, alternateVariant: candidate, score };
      }
    }
  }

  expect(
    best,
    "Catalog must contain at least one multi-variant product with a switchable size or color"
  ).not.toBeNull();

  return {
    product: best!.product,
    defaultVariant: best!.defaultVariant,
    alternateVariant: best!.alternateVariant
  };
}

test.describe("Product Detail Page (Modular Editorial PDP)", () => {
  test("renders gallery, buy box, switches variants with updated readouts/stock/price, zero overflow, and passes axe", async ({
    page,
    viewport
  }) => {
    const { product, defaultVariant, alternateVariant } =
      await discoverMultiVariantProduct(page);
    await page.goto(`/products/${product.slug}`);

    // Editorial serif H1 >= 28px and Breadcrumbs
    const h1 = page.getByRole("heading", { level: 1 });
    await expect(h1).toBeVisible();
    const h1Size = await h1.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    expect(h1Size).toBeGreaterThanOrEqual(28);
    await expect(page.getByRole("navigation", { name: "Breadcrumb" })).toBeVisible();

    // Primary gallery frame on solid surface with priority hero image & valid slide tabIndex
    const galleryStage = page.locator("[data-testid='pdp-gallery-stage']");
    await expect(galleryStage).toBeVisible();
    const primaryImg = galleryStage.locator("img").first();
    await expect(primaryImg).toBeVisible();
    await expect(primaryImg).toHaveAttribute("fetchpriority", "high");
    const slideButtons = galleryStage.locator("button[aria-label^='Zoom ']");
    const slideCount = await slideButtons.count();
    expect(slideCount).toBeGreaterThan(0);
    await expect(slideButtons.first()).toHaveAttribute("tabindex", "0");
    if (slideCount > 1) {
      await expect(slideButtons.nth(1)).toHaveAttribute("tabindex", "-1");
    }

    const buyBox = page.locator("[data-testid='pdp-buy-box']");
    await expect(buyBox).toBeVisible();
    const stockStatus = buyBox.locator("[data-testid='pdp-stock-status']");
    await expect(stockStatus).toContainText(expectedStockLabel(defaultVariant.stock));
    await expect(buyBox).toContainText(formatBdtMinor(defaultVariant.price));

    // Verify touch targets >= 44px on size & color selectors
    const colorGroup = buyBox.getByRole("group", { name: /select color/i });
    const sizeGroup = buyBox.getByRole("group", { name: /select size/i });

    if (await colorGroup.isVisible().catch(() => false)) {
      const firstColorBox = await colorGroup.locator("button").first().boundingBox();
      expect(firstColorBox).not.toBeNull();
      expect(firstColorBox!.width).toBeGreaterThanOrEqual(44);
      expect(firstColorBox!.height).toBeGreaterThanOrEqual(44);
    }

    if (await sizeGroup.isVisible().catch(() => false)) {
      const firstSizeBox = await sizeGroup.locator("button:not([disabled])").first().boundingBox();
      expect(firstSizeBox).not.toBeNull();
      expect(firstSizeBox!.height).toBeGreaterThanOrEqual(44);
    }

    // Switch to the alternate variant (color and/or size) and assert readouts update
    let switched = false;
    const colorChanged =
      alternateVariant.color.trim().toLowerCase() !== defaultVariant.color.trim().toLowerCase();
    const sizeChanged =
      alternateVariant.size.trim().toLowerCase() !== defaultVariant.size.trim().toLowerCase();

    if (colorChanged && alternateVariant.color.trim()) {
      const escapedColor = alternateVariant.color.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const colorBtn = colorGroup.getByRole("button", {
        name: new RegExp(`^Select color ${escapedColor}( \\(out of stock\\))?$`, "i")
      });
      await expect(colorBtn).toBeVisible();
      await colorBtn.click();
      await expect(colorBtn).toHaveAttribute("aria-pressed", "true");
      await expect(buyBox).toContainText(`Color: ${alternateVariant.color}`);
      switched = true;
    }

    if (sizeChanged && alternateVariant.size.trim() && alternateVariant.stock > 0) {
      const sizeBtn = sizeGroup.getByRole("button", {
        name: new RegExp(`^Size ${alternateVariant.size.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(,|$)`, "i")
      });
      await expect(sizeBtn).toBeVisible();
      await expect(sizeBtn).toBeEnabled();
      await sizeBtn.click();
      await expect(sizeBtn).toHaveAttribute("aria-pressed", "true");
      await expect(buyBox).toContainText(`Size: ${alternateVariant.size}`);
      switched = true;
    }

    expect(switched).toBe(true);

    // Assert updated price, stock status, and mobile-bar summary reflect the selected variant
    await expect(buyBox).toContainText(formatBdtMinor(alternateVariant.price));
    await expect(stockStatus).toContainText(expectedStockLabel(alternateVariant.stock));

    if (viewport && viewport.width < 1024) {
      const mobileBar = page.locator("[data-testid='pdp-mobile-bar']");
      await expect(mobileBar).toBeVisible();
      await expect(mobileBar).toContainText(formatBdtMinor(alternateVariant.price));
      if (alternateVariant.color.trim()) {
        await expect(mobileBar).toContainText(alternateVariant.color);
      }
      if (alternateVariant.size.trim() && alternateVariant.stock > 0) {
        await expect(mobileBar).toContainText(alternateVariant.size);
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
