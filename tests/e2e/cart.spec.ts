import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

type ApiVariant = { id: string; sku: string; color: string; size: string; price: number; stock: number };
type ApiProduct = { slug: string; name: string; variants: ApiVariant[] };
type CouponValidation = {
  valid?: boolean;
  code?: string;
  kind?: "PERCENTAGE" | "FIXED_AMOUNT" | "FREE_SHIPPING";
  value?: number;
  maxDiscount?: number | null;
  discountAmount?: number;
};

const FREE_THRESHOLD = 300_000;
const DHAKA_SHIPPING = 8_000;

const formatBdt = (minor: number) => `BDT ${Math.round(minor / 100).toLocaleString("en-US")}`;
const shippingFor = (subtotal: number) => (subtotal >= FREE_THRESHOLD ? 0 : DHAKA_SHIPPING);

function calcDiscount(subtotal: number, shipping: number, c: CouponValidation): number {
  const raw =
    c.kind === "PERCENTAGE"
      ? Math.floor((subtotal * (c.value ?? 0)) / 100)
      : c.kind === "FIXED_AMOUNT"
        ? Math.min(c.value ?? 0, subtotal)
        : shipping;
  return c.maxDiscount ? Math.min(raw, c.maxDiscount) : raw;
}

async function discoverProduct(page: Page): Promise<{ product: ApiProduct; variant: ApiVariant }> {
  const res = await page.request.get("/api/products?per_page=50");
  expect(res.ok()).toBe(true);
  const { products = [] } = (await res.json()) as { products?: ApiProduct[] };

  let best: { product: ApiProduct; variant: ApiVariant; score: number } | null = null;
  for (const product of products) {
    const variant = product.variants.find((v) => v.stock > 0);
    if (!variant || variant.stock < 2) continue;
    let score = 1;
    if (variant.price >= 150_000 && variant.price < FREE_THRESHOLD) score += 10;
    else if (variant.price < FREE_THRESHOLD) score += 5;
    if (variant.price * 2 >= FREE_THRESHOLD) score += 4;
    if (!best || score > best.score) best = { product, variant, score };
  }
  expect(best, "Catalog needs an in-stock product with default variant stock >= 2").not.toBeNull();
  return { product: best!.product, variant: best!.variant };
}

async function discoverActiveCoupon(page: Page): Promise<string | null> {
  await page.goto("/offers");
  const firstCode = page.locator("main article .font-mono").first();
  if ((await firstCode.count()) === 0) return null;
  return ((await firstCode.textContent()) ?? "").trim() || null;
}

async function addFromPdp(page: Page, slug: string, vpWidth: number) {
  await page.goto(`/products/${slug}`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const postPromise = page.waitForResponse(
    (r) => r.url().includes("/api/cart") && r.request().method() === "POST"
  );
  const container = page.locator(vpWidth < 1024 ? "[data-testid='pdp-mobile-bar']" : "[data-testid='pdp-buy-box']");
  await expect(container).toBeVisible();
  await container.getByRole("button", { name: /add to bag/i }).click();
  expect((await postPromise).ok()).toBe(true);
}

async function expectNoCriticalAxe(page: Page, selector: string) {
  const { violations } = await new AxeBuilder({ page }).include(selector).analyze();
  expect(violations.filter((v) => v.impact === "serious" || v.impact === "critical")).toEqual([]);
}

test.describe("Cart Drawer & Cart Page", () => {
  test("opens glass Sheet CartDrawer with FreeShippingBar, updates subtotal via QtyStepper, and closes on navigation/back", async ({
    page,
    viewport
  }) => {
    const vpWidth = viewport?.width ?? 1440;
    const { product, variant } = await discoverProduct(page);
    await addFromPdp(page, product.slug, vpWidth);

    const sheet = page.locator("dialog.elaris-sheet[open]");
    await expect(sheet).toBeVisible();
    await expect(page.getByRole("dialog", { name: /your shopping bag/i })).toBeVisible();
    await expect(sheet).toHaveAttribute("data-side", vpWidth < 768 ? "bottom" : "right");
    await expect(sheet).toContainText(product.name);

    const shippingBar = sheet.locator("[data-testid='free-shipping-bar']");
    const progressBar = shippingBar.getByRole("progressbar");
    await expect(progressBar).toHaveAttribute("aria-valuemin", "0");
    await expect(progressBar).toHaveAttribute("aria-valuemax", String(FREE_THRESHOLD));
    await expect(progressBar).toHaveAttribute("aria-valuenow", String(Math.min(variant.price, FREE_THRESHOLD)));
    if (variant.price < FREE_THRESHOLD) {
      await expect(shippingBar).not.toContainText("100%");
    }

    const drawerSubtotal = sheet.locator("[data-testid='cart-drawer-subtotal']");
    await expect(drawerSubtotal).toContainText(formatBdt(variant.price));

    const increaseBtn = sheet.getByRole("button", { name: /increase quantity/i }).first();
    const decreaseBtn = sheet.getByRole("button", { name: /decrease quantity/i }).first();
    const qtyInput = sheet.getByRole("textbox", { name: /quantity/i }).first();
    const incBox = await increaseBtn.boundingBox();
    expect(incBox!.width).toBeGreaterThanOrEqual(44);
    expect(incBox!.height).toBeGreaterThanOrEqual(44);

    // Increment 1 -> 2
    const patchInc = page.waitForResponse((r) => r.url().includes("/api/cart") && r.request().method() === "PATCH");
    await increaseBtn.click();
    expect((await patchInc).ok()).toBe(true);
    await expect(qtyInput).toHaveValue("2");
    await expect(drawerSubtotal).toContainText(formatBdt(variant.price * 2));
    await expect(progressBar).toHaveAttribute("aria-valuenow", String(Math.min(variant.price * 2, FREE_THRESHOLD)));
    if (variant.price * 2 >= FREE_THRESHOLD) {
      await expect(shippingBar).toContainText(/complimentary delivery unlocked/i);
    }

    // Decrement 2 -> 1
    const patchDec = page.waitForResponse((r) => r.url().includes("/api/cart") && r.request().method() === "PATCH");
    await decreaseBtn.click();
    expect((await patchDec).ok()).toBe(true);
    await expect(qtyInput).toHaveValue("1");
    await expect(drawerSubtotal).toContainText(formatBdt(variant.price));

    // Blur without changing value must not emit a redundant PATCH /api/cart
    let redundantPatches = 0;
    const onReq = (req: { url: () => string; method: () => string }) => {
      if (req.url().includes("/api/cart") && req.method() === "PATCH") redundantPatches += 1;
    };
    page.on("request", onReq);
    await qtyInput.focus();
    await qtyInput.blur();
    await page.waitForTimeout(200);
    page.off("request", onReq);
    expect(redundantPatches).toBe(0);

    const checkoutLink = sheet.getByRole("link", { name: /checkout/i });
    const viewBagLink = sheet.getByRole("link", { name: /view bag/i });
    await expect(checkoutLink).toHaveAttribute("href", "/checkout");
    await expect(viewBagLink).toHaveAttribute("href", "/cart");
    for (const link of [checkoutLink, viewBagLink]) {
      expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }

    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
    await expectNoCriticalAxe(page, "dialog.elaris-sheet");

    // Clicking View bag navigates to /cart and closes drawer
    await viewBagLink.click();
    await page.waitForURL(/\/cart$/);
    await expect(sheet).toHaveCount(0);

    // Browser Back navigation closes an open CartDrawer automatically
    const bagTrigger =
      vpWidth < 1024
        ? page.getByRole("navigation", { name: "Mobile bottom navigation" }).getByRole("button", { name: /bag/i })
        : page.locator("header").getByRole("button", { name: /bag/i });
    await bagTrigger.click();
    await expect(sheet).toBeVisible();
    await page.goBack();
    await page.waitForURL(new RegExp(`/products/${product.slug}$`));
    await expect(sheet).toHaveCount(0);
  });

  test("/cart page renders 2-column glass summary, recalculates coupons across qty changes, removes to EmptyState, zero overflow, axe clean", async ({
    page,
    viewport
  }) => {
    const vpWidth = viewport?.width ?? 1440;
    const activeCoupon = await discoverActiveCoupon(page);
    const { product, variant } = await discoverProduct(page);
    await addFromPdp(page, product.slug, vpWidth);

    const sheet = page.locator("dialog.elaris-sheet[open]");
    await expect(sheet).toBeVisible();
    await sheet.getByRole("link", { name: /view bag/i }).click();
    await page.waitForURL(/\/cart$/);
    await expect(sheet).toHaveCount(0);

    const h1 = page.getByRole("heading", { level: 1 });
    await expect(h1).toBeVisible();
    expect(await h1.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(28);
    await expect(page.getByRole("navigation", { name: "Breadcrumb" })).toBeVisible();

    await expect(page.locator("main [data-testid='free-shipping-bar']")).toBeVisible();
    const itemRow = page.locator("main [data-testid='cart-item-row']").first();
    await expect(itemRow).toContainText(product.name);

    const summaryCard = page.locator("main aside.glass");
    const grandTotalEl = summaryCard.locator("[data-testid='cart-grand-total']");
    const shipping1 = shippingFor(variant.price);
    await expect(grandTotalEl).toHaveText(formatBdt(variant.price + shipping1));

    const promoInput = summaryCard.getByRole("textbox", { name: /promo code/i });
    expect(await promoInput.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(16);
    expect((await promoInput.boundingBox())!.height).toBeGreaterThanOrEqual(44);

    // 1) Live invalid coupon rejection via /api/coupons/validate
    const applyBtn = summaryCard.getByRole("button", { name: /^apply$/i });
    const invalidResP = page.waitForResponse((r) => r.url().includes("/api/coupons/validate") && r.request().method() === "POST");
    await promoInput.fill("ELARISINVALID99");
    await applyBtn.click();
    expect((await invalidResP).ok()).toBe(false);
    await expect(summaryCard.getByRole("alert")).toBeVisible();
    await expect(summaryCard.locator("[data-testid='cart-discount-row']")).toHaveCount(0);

    // 2) Valid coupon application, exact discounted total, and post-coupon qty recalculation
    const usedRouteFallback = !activeCoupon;
    const codeToApply = activeCoupon ?? "WELCOME10";
    if (usedRouteFallback) {
      await page.route("**/api/coupons/validate", async (route) => {
        const body = route.request().postDataJSON() as { code?: string; cartSubtotal?: number };
        const sub = Number(body.cartSubtotal) || variant.price;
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
            discountAmount: Math.floor((sub * 10) / 100)
          })
        });
      });
    }

    const validResP = page.waitForResponse((r) => r.url().includes("/api/coupons/validate") && r.request().method() === "POST");
    await promoInput.fill(codeToApply);
    await applyBtn.click();
    const validRes = await validResP;
    const validData = (await validRes.json()) as CouponValidation;
    if (usedRouteFallback) {
      await page.unroute("**/api/coupons/validate");
      expect(validRes.ok() && validData.valid).toBe(true);
    }

    if (validRes.ok() && validData.valid) {
      await expect(summaryCard).toContainText(validData.code ?? codeToApply);
      const disc1 = validData.discountAmount ?? 0;
      const expectedTotal1 = Math.max(0, variant.price + shipping1 - disc1);
      await expect(grandTotalEl).toHaveText(formatBdt(expectedTotal1));
      if (disc1 > 0) {
        await expect(summaryCard.locator("[data-testid='cart-discount-row']")).toContainText(`-${formatBdt(disc1)}`);
      }

      // Increment qty 1 -> 2 on /cart while coupon is active and verify recalculated discount & total
      const patchQty2 = page.waitForResponse((r) => r.url().includes("/api/cart") && r.request().method() === "PATCH");
      await itemRow.getByRole("button", { name: /increase quantity/i }).click();
      expect((await patchQty2).ok()).toBe(true);
      await expect(itemRow.getByRole("textbox", { name: /quantity/i })).toHaveValue("2");

      const sub2 = variant.price * 2;
      const ship2 = shippingFor(sub2);
      const disc2 = calcDiscount(sub2, ship2, validData);
      const expectedTotal2 = Math.max(0, sub2 + ship2 - disc2);
      await expect(grandTotalEl).toHaveText(formatBdt(expectedTotal2));
      if (disc2 > 0) {
        await expect(summaryCard.locator("[data-testid='cart-discount-row']")).toContainText(`-${formatBdt(disc2)}`);
      }

      // Remove coupon and verify undiscounted total for qty 2
      const removeCouponBtn = summaryCard.getByRole("button", { name: /remove coupon/i });
      const rcBox = await removeCouponBtn.boundingBox();
      expect(rcBox!.width).toBeGreaterThanOrEqual(44);
      expect(rcBox!.height).toBeGreaterThanOrEqual(44);
      await removeCouponBtn.click();
      await expect(summaryCard.locator("[data-testid='cart-discount-row']")).toHaveCount(0);
      await expect(grandTotalEl).toHaveText(formatBdt(sub2 + ship2));
    } else {
      await expect(summaryCard.getByRole("alert")).toBeVisible();
    }

    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
    if (vpWidth >= 1024) {
      await page.setViewportSize({ width: 1024, height: 900 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
      await page.setViewportSize({ width: vpWidth, height: viewport?.height ?? 900 });
    }
    await expectNoCriticalAxe(page, "main");

    // Remove item -> EmptyState with CTA to /shop
    const removeItemBtn = itemRow.getByRole("button", {
      name: new RegExp(`remove ${product.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "i")
    });
    const rmBox = await removeItemBtn.boundingBox();
    expect(rmBox!.width).toBeGreaterThanOrEqual(44);
    expect(rmBox!.height).toBeGreaterThanOrEqual(44);
    const delPromise = page.waitForResponse((r) => r.url().includes("/api/cart") && r.request().method() === "DELETE");
    await removeItemBtn.click();
    expect((await delPromise).ok()).toBe(true);

    await expect(page.locator("main")).toContainText(/your shopping bag is empty/i);
    await expect(page.locator("main").getByRole("link", { name: /shop|collection/i }).first()).toHaveAttribute("href", "/shop");
    await expectNoCriticalAxe(page, "main");
  });
});
