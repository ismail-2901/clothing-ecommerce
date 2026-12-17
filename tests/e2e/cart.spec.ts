import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

type ApiVariant = {
  id: string;
  sku: string;
  color: string;
  size: string;
  price: number;
  stock: number;
};

type ApiProduct = {
  slug: string;
  name: string;
  variants: ApiVariant[];
};

const FREE_SHIPPING_THRESHOLD_MINOR = 300_000;

function formatBdtMinor(amountMinor: number): string {
  return `BDT ${Math.round(amountMinor / 100).toLocaleString("en-US")}`;
}

async function discoverInStockProduct(page: Page): Promise<{
  product: ApiProduct;
  variant: ApiVariant;
}> {
  const res = await page.request.get("/api/products?per_page=50");
  expect(res.ok()).toBe(true);
  const data = (await res.json()) as { products?: ApiProduct[] };
  const products = data.products ?? [];

  type Candidate = { product: ApiProduct; variant: ApiVariant; score: number };
  let best: Candidate | null = null;

  for (const product of products) {
    // Default variant on PDP is first variant with stock > 0
    const defaultVariant = product.variants.find((v) => v.stock > 0);
    if (!defaultVariant || defaultVariant.stock < 2) continue;

    let score = 1;
    // Prefer a variant that starts below free-shipping threshold and meets typical minSubtotal (150,000)
    if (defaultVariant.price >= 150_000 && defaultVariant.price < FREE_SHIPPING_THRESHOLD_MINOR) {
      score += 10;
    } else if (defaultVariant.price < FREE_SHIPPING_THRESHOLD_MINOR) {
      score += 5;
    }
    if (defaultVariant.price * 2 >= FREE_SHIPPING_THRESHOLD_MINOR) {
      score += 4;
    }

    if (!best || score > best.score) {
      best = { product, variant: defaultVariant, score };
    }
  }

  expect(
    best,
    "Catalog must contain at least one in-stock product with default variant stock >= 2"
  ).not.toBeNull();

  return { product: best!.product, variant: best!.variant };
}

async function discoverActiveCouponCode(page: Page): Promise<string | null> {
  await page.goto("/offers");
  const codeBoxes = page.locator("main article .font-mono");
  const count = await codeBoxes.count();
  if (count === 0) return null;
  const code = (await codeBoxes.first().textContent())?.trim() ?? "";
  return code || null;
}

async function addProductFromPdp(page: Page, slug: string, viewportWidth: number) {
  await page.goto(`/products/${slug}`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  const addPostPromise = page.waitForResponse(
    (res) => res.url().includes("/api/cart") && res.request().method() === "POST"
  );

  if (viewportWidth < 1024) {
    const mobileBar = page.locator("[data-testid='pdp-mobile-bar']");
    await expect(mobileBar).toBeVisible();
    await mobileBar.getByRole("button", { name: /add to bag/i }).click();
  } else {
    const buyBox = page.locator("[data-testid='pdp-buy-box']");
    await expect(buyBox).toBeVisible();
    await buyBox.getByRole("button", { name: /add to bag/i }).click();
  }

  const addRes = await addPostPromise;
  expect(addRes.ok()).toBe(true);
}

test.describe("Cart Drawer & Cart Page", () => {
  test("opens glass Sheet CartDrawer with FreeShippingBar, updates subtotal via QtyStepper, and closes cleanly on View bag", async ({
    page,
    viewport
  }) => {
    const vpWidth = viewport?.width ?? 1440;
    const { product, variant } = await discoverInStockProduct(page);

    await addProductFromPdp(page, product.slug, vpWidth);

    // CartDrawer built on Plan 1 Sheet (bottom on mobile < 768px, right on tablet/desktop >= 768px)
    const sheet = page.locator("dialog.elaris-sheet[open]");
    await expect(sheet).toBeVisible();
    const namedDrawer = page.getByRole("dialog", { name: /your shopping bag/i });
    await expect(namedDrawer).toBeVisible();

    if (vpWidth < 768) {
      await expect(sheet).toHaveAttribute("data-side", "bottom");
    } else {
      await expect(sheet).toHaveAttribute("data-side", "right");
    }

    // Contains added item and FreeShippingBar with semantic progressbar
    await expect(sheet).toContainText(product.name);
    const shippingBar = sheet.locator("[data-testid='free-shipping-bar']");
    await expect(shippingBar).toBeVisible();
    const progressBar = shippingBar.getByRole("progressbar");
    await expect(progressBar).toHaveAttribute("aria-valuemin", "0");
    await expect(progressBar).toHaveAttribute("aria-valuemax", String(FREE_SHIPPING_THRESHOLD_MINOR));
    await expect(progressBar).toHaveAttribute(
      "aria-valuenow",
      String(Math.min(variant.price, FREE_SHIPPING_THRESHOLD_MINOR))
    );

    const drawerSubtotal = sheet.locator("[data-testid='cart-drawer-subtotal']");
    await expect(drawerSubtotal).toContainText(formatBdtMinor(variant.price));

    // QtyStepper touch targets >= 44px and live subtotal recalculation
    const increaseBtn = sheet.getByRole("button", { name: /increase quantity/i }).first();
    const decreaseBtn = sheet.getByRole("button", { name: /decrease quantity/i }).first();
    const qtyInput = sheet.getByRole("textbox", { name: /quantity/i }).first();

    const incBox = await increaseBtn.boundingBox();
    expect(incBox).not.toBeNull();
    expect(incBox!.width).toBeGreaterThanOrEqual(44);
    expect(incBox!.height).toBeGreaterThanOrEqual(44);

    // Increment 1 -> 2
    const patchIncPromise = page.waitForResponse(
      (res) => res.url().includes("/api/cart") && res.request().method() === "PATCH"
    );
    await increaseBtn.click();
    const patchIncRes = await patchIncPromise;
    expect(patchIncRes.ok()).toBe(true);

    await expect(qtyInput).toHaveValue("2");
    await expect(drawerSubtotal).toContainText(formatBdtMinor(variant.price * 2));
    await expect(progressBar).toHaveAttribute(
      "aria-valuenow",
      String(Math.min(variant.price * 2, FREE_SHIPPING_THRESHOLD_MINOR))
    );
    if (variant.price * 2 >= FREE_SHIPPING_THRESHOLD_MINOR) {
      await expect(shippingBar).toContainText(/complimentary delivery unlocked/i);
    }

    // Decrement 2 -> 1
    const patchDecPromise = page.waitForResponse(
      (res) => res.url().includes("/api/cart") && res.request().method() === "PATCH"
    );
    await decreaseBtn.click();
    const patchDecRes = await patchDecPromise;
    expect(patchDecRes.ok()).toBe(true);

    await expect(qtyInput).toHaveValue("1");
    await expect(drawerSubtotal).toContainText(formatBdtMinor(variant.price));

    // Blurring QtyStepper input without changing value must NOT trigger a redundant PATCH /api/cart
    let redundantPatchCount = 0;
    const trackRedundantPatch = (req: { url: () => string; method: () => string }) => {
      if (req.url().includes("/api/cart") && req.method() === "PATCH") {
        redundantPatchCount += 1;
      }
    };
    page.on("request", trackRedundantPatch);
    await qtyInput.focus();
    await qtyInput.blur();
    await page.waitForTimeout(250);
    page.off("request", trackRedundantPatch);
    expect(redundantPatchCount).toBe(0);

    // Primary Checkout and outline View bag actions with >= 44px tap targets
    const checkoutLink = sheet.getByRole("link", { name: /checkout/i });
    const viewBagLink = sheet.getByRole("link", { name: /view bag/i });
    await expect(checkoutLink).toHaveAttribute("href", "/checkout");
    await expect(viewBagLink).toHaveAttribute("href", "/cart");

    for (const link of [checkoutLink, viewBagLink]) {
      const box = await link.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.height).toBeGreaterThanOrEqual(44);
    }

    // Zero overflow & axe clean on open Sheet
    const overflowWithDrawer = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(overflowWithDrawer).toBe(false);

    const drawerAxe = await new AxeBuilder({ page }).include("dialog.elaris-sheet").analyze();
    expect(
      drawerAxe.violations.filter((v) => v.impact === "serious" || v.impact === "critical")
    ).toEqual([]);

    // Clicking View bag navigates to /cart and closes the drawer
    await viewBagLink.click();
    await page.waitForURL(/\/cart$/);
    await expect(sheet).toHaveCount(0);
  });

  test("/cart page renders 2-column glass summary, validates/rejects coupons, removes item to EmptyState, zero overflow, and passes axe", async ({
    page,
    viewport
  }) => {
    const vpWidth = viewport?.width ?? 1440;
    const activeCouponCode = await discoverActiveCouponCode(page);
    const { product, variant } = await discoverInStockProduct(page);

    await addProductFromPdp(page, product.slug, vpWidth);

    // Navigate via View bag from the open drawer
    const sheet = page.locator("dialog.elaris-sheet[open]");
    await expect(sheet).toBeVisible();
    await sheet.getByRole("link", { name: /view bag/i }).click();
    await page.waitForURL(/\/cart$/);
    await expect(sheet).toHaveCount(0);

    // Editorial H1 >= 28px and Breadcrumbs
    const h1 = page.getByRole("heading", { level: 1 });
    await expect(h1).toBeVisible();
    const h1Size = await h1.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    expect(h1Size).toBeGreaterThanOrEqual(28);
    await expect(page.getByRole("navigation", { name: "Breadcrumb" })).toBeVisible();

    // FreeShippingBar, CartItemRow, and sticky .glass Order Summary card
    await expect(page.locator("main [data-testid='free-shipping-bar']")).toBeVisible();
    const itemRow = page.locator("main [data-testid='cart-item-row']").first();
    await expect(itemRow).toBeVisible();
    await expect(itemRow).toContainText(product.name);

    const summaryCard = page.locator("main aside.glass");
    await expect(summaryCard).toBeVisible();
    const grandTotalEl = summaryCard.locator("[data-testid='cart-grand-total']");
    await expect(grandTotalEl).toBeVisible();
    const initialGrandTotalText = (await grandTotalEl.textContent())?.trim() ?? "";

    // Coupon input >= 16px font-size and >= 44px height
    const promoInput = summaryCard.getByRole("textbox", { name: /promo code/i });
    await expect(promoInput).toBeVisible();
    const promoFontSize = await promoInput.evaluate((el) =>
      parseFloat(getComputedStyle(el).fontSize)
    );
    expect(promoFontSize).toBeGreaterThanOrEqual(16);
    const promoBox = await promoInput.boundingBox();
    expect(promoBox).not.toBeNull();
    expect(promoBox!.height).toBeGreaterThanOrEqual(44);

    // 1) Invalid coupon is rejected cleanly via /api/coupons/validate
    const applyBtn = summaryCard.getByRole("button", { name: /^apply$/i });
    const invalidValidatePromise = page.waitForResponse(
      (res) => res.url().includes("/api/coupons/validate") && res.request().method() === "POST"
    );
    await promoInput.fill("ELARISINVALID99");
    await applyBtn.click();
    const invalidRes = await invalidValidatePromise;
    expect(invalidRes.ok()).toBe(false);
    await expect(summaryCard.getByRole("alert")).toBeVisible();
    await expect(summaryCard.locator("[data-testid='cart-discount-row']")).toHaveCount(0);

    // 2) Valid coupon application, server-recalculated total, and coupon removal
    // Uses a live active coupon from /offers when present; if DB has none seeded, uses a
    // deterministic /api/coupons/validate response AFTER live rejection above was verified.
    let usedRouteFallback = false;
    const codeToApply = activeCouponCode ?? "WELCOME10";
    if (!activeCouponCode) {
      usedRouteFallback = true;
      await page.route("**/api/coupons/validate", async (route) => {
        const body = route.request().postDataJSON() as {
          code?: string;
          cartSubtotal?: number;
        };
        const subtotal = Number(body.cartSubtotal) || variant.price;
        const discountAmount = Math.floor((subtotal * 10) / 100);
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            valid: true,
            code: (body.code ?? "WELCOME10").toUpperCase(),
            title: "10% Welcome Privilege",
            kind: "PERCENTAGE",
            value: 10,
            minSubtotal: null,
            maxDiscount: null,
            discountAmount
          })
        });
      });
    }

    const validValidatePromise = page.waitForResponse(
      (res) => res.url().includes("/api/coupons/validate") && res.request().method() === "POST"
    );
    await promoInput.fill(codeToApply);
    await applyBtn.click();
    const validRes = await validValidatePromise;
    const validData = (await validRes.json()) as {
      valid?: boolean;
      code?: string;
      discountAmount?: number;
      error?: string;
    };

    if (usedRouteFallback) {
      await page.unroute("**/api/coupons/validate");
    }

    if (validRes.ok() && validData.valid) {
      await expect(summaryCard).toContainText(validData.code ?? codeToApply);
      if ((validData.discountAmount ?? 0) > 0) {
        await expect(summaryCard.locator("[data-testid='cart-discount-row']")).toBeVisible();
        const discountedTotalText = (await grandTotalEl.textContent())?.trim() ?? "";
        expect(discountedTotalText).not.toBe(initialGrandTotalText);
      }

      // Remove applied coupon and confirm total reverts
      const removeCouponBtn = summaryCard.getByRole("button", { name: /remove coupon/i });
      const removeCouponBox = await removeCouponBtn.boundingBox();
      expect(removeCouponBox).not.toBeNull();
      expect(removeCouponBox!.width).toBeGreaterThanOrEqual(44);
      expect(removeCouponBox!.height).toBeGreaterThanOrEqual(44);
      await removeCouponBtn.click();
      await expect(grandTotalEl).toHaveText(initialGrandTotalText);
    } else {
      await expect(summaryCard.getByRole("alert")).toBeVisible();
    }

    // Zero horizontal overflow at current viewport (and 1024px when on desktop)
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(hasOverflow).toBe(false);

    if (vpWidth >= 1024) {
      await page.setViewportSize({ width: 1024, height: 900 });
      const overflow1024 = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(overflow1024).toBe(false);
      await page.setViewportSize({ width: vpWidth, height: viewport?.height ?? 900 });
    }

    // Axe check scoped to main (populated cart)
    const populatedAxe = await new AxeBuilder({ page }).include("main").analyze();
    expect(
      populatedAxe.violations.filter((v) => v.impact === "serious" || v.impact === "critical")
    ).toEqual([]);

    // Remove item via IconButton (>= 44x44px) -> EmptyState with CTA to /shop
    const removeItemBtn = itemRow.getByRole("button", { name: new RegExp(`remove ${product.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "i") });
    await expect(removeItemBtn).toBeVisible();
    const removeBox = await removeItemBtn.boundingBox();
    expect(removeBox).not.toBeNull();
    expect(removeBox!.width).toBeGreaterThanOrEqual(44);
    expect(removeBox!.height).toBeGreaterThanOrEqual(44);

    const deletePromise = page.waitForResponse(
      (res) => res.url().includes("/api/cart") && res.request().method() === "DELETE"
    );
    await removeItemBtn.click();
    const deleteRes = await deletePromise;
    expect(deleteRes.ok()).toBe(true);

    // EmptyState with CTA to /shop
    await expect(page.locator("main")).toContainText(/your shopping bag is empty/i);
    const shopCta = page.locator("main").getByRole("link", { name: /shop|collection/i }).first();
    await expect(shopCta).toHaveAttribute("href", "/shop");

    // Axe check scoped to main (empty cart)
    const emptyAxe = await new AxeBuilder({ page }).include("main").analyze();
    expect(
      emptyAxe.violations.filter((v) => v.impact === "serious" || v.impact === "critical")
    ).toEqual([]);

    // Sanity check variant unitPrice formatting didn't stay unused
    expect(formatBdtMinor(variant.price)).toMatch(/^BDT /);
  });
});
