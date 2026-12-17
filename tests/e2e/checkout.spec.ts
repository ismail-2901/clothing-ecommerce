import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

type ApiVariant = { id: string; sku: string; color: string; size: string; price: number; stock: number };
type ApiProduct = { slug: string; name: string; variants: ApiVariant[] };

async function discoverInStockProduct(page: Page, preferUnderThreshold = false): Promise<{ product: ApiProduct; variant: ApiVariant }> {
  const res = await page.request.get("/api/products?per_page=50");
  expect(res.ok()).toBe(true);
  const { products = [] } = (await res.json()) as { products?: ApiProduct[] };

  const candidates = products
    .map((product) => ({ product, variant: product.variants[0] }))
    .filter((entry): entry is { product: ApiProduct; variant: ApiVariant } => Boolean(entry.variant && entry.variant.stock > 0))
    .sort((a, b) => {
      const aPref = preferUnderThreshold && a.variant.price < 300_000 ? 1 : 0;
      const bPref = preferUnderThreshold && b.variant.price < 300_000 ? 1 : 0;
      if (aPref !== bPref) return bPref - aPref;
      return b.variant.stock - a.variant.stock;
    });

  for (const candidate of candidates) {
    const probe = await page.request.post("/api/cart", {
      data: { variantId: candidate.variant.id, quantity: 1 }
    });
    if (probe.ok()) {
      await page.request.post("/api/cart/clear");
      return candidate;
    }
  }

  throw new Error("Catalog must contain at least one purchasable in-stock default variant");
}

async function addProductToBag(page: Page, slug: string, variant: ApiVariant, vpWidth: number) {
  await page.goto(`/products/${slug}`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const colorBtn = page.getByRole("button", { name: `Select color ${variant.color}`, exact: true });
  if ((await colorBtn.count()) > 0 && (await colorBtn.getAttribute("aria-pressed")) !== "true") {
    await colorBtn.click();
  }
  const sizeBtn = page.getByRole("button", { name: `Size ${variant.size}`, exact: true });
  if ((await sizeBtn.count()) > 0 && (await sizeBtn.getAttribute("aria-pressed")) !== "true") {
    await sizeBtn.click();
  }
  const cartPost = page.waitForResponse(
    (r) => r.url().includes("/api/cart") && r.request().method() === "POST"
  );
  const buyContainer = page.locator(
    vpWidth < 1024 ? "[data-testid='pdp-mobile-bar']" : "[data-testid='pdp-buy-box']"
  );
  await expect(buyContainer).toBeVisible();
  await buyContainer.getByRole("button", { name: /add to bag/i }).click();
  expect((await cartPost).ok()).toBe(true);
}

async function fillCheckoutSteps(page: Page, email: string) {
  // Step 1: Contact
  await page.locator("#fullName").fill("Rahim Uddin");
  await page.locator("#email").fill(email);
  await page.locator("#phone").fill("01712345678");
  await expect(page.getByTestId("phone-normalized-preview")).toContainText("+8801712345678");
  await page.getByRole("button", { name: /continue to address/i }).click();

  // Step 2: Address (Division -> District -> Area)
  await expect(page.locator("#division")).toBeVisible();
  await page.locator("#division").selectOption("Dhaka");
  await page.locator("#city").selectOption("Dhaka");
  const areaSelect = page.locator("#area-select");
  if (await areaSelect.isVisible()) {
    await areaSelect.selectOption("Banani");
  }
  await page.locator("#address").fill("House 42, Road 11, Block C");
  await page.locator("#postalCode").fill("1213");
  await page.getByRole("button", { name: /continue to delivery/i }).click();

  // Step 3: Delivery speed -> Step 4: Payment
  await expect(page.getByTestId("checkout-step-delivery")).toContainText(/standard courier/i);
  await page.getByRole("button", { name: /continue to payment/i }).click();
  await expect(page.locator('input[name="paymentMethod"][value="COD"]')).toBeChecked();
}

async function expectNoCriticalAxe(page: Page, selector: string) {
  const { violations } = await new AxeBuilder({ page }).include(selector).analyze();
  expect(violations.filter((v) => v.impact === "serious" || v.impact === "critical")).toEqual([]);
}

test.describe("Checkout, Success & Order Tracking", () => {
  test("full guest checkout flow -> confirmation with copy toast -> live order tracking", async ({
    page,
    viewport,
    browser
  }) => {
    const vpWidth = viewport?.width ?? 1440;
    const { product, variant } = await discoverInStockProduct(page);
    await addProductToBag(page, product.slug, variant, vpWidth);

    await page.goto("/checkout");
    await expect(page.getByRole("heading", { level: 1, name: /checkout/i })).toBeVisible();
    await expect(page.locator("nav[aria-label='Mobile bottom navigation']")).toHaveCount(0);

    const uniqueEmail = `guest-${Date.now()}@example.com`;
    await fillCheckoutSteps(page, uniqueEmail);

    const orderResPromise = page.waitForResponse(
      (res) => res.url().includes("/api/orders") && res.request().method() === "POST",
      { timeout: 15_000 }
    );
    await page.getByTestId("place-order-button").click();

    const orderRes = await orderResPromise;
    expect(orderRes.status()).toBe(201);
    const orderData = (await orderRes.json()) as { orderNumber?: string };
    expect(orderData.orderNumber).toBeTruthy();
    const orderNumber = orderData.orderNumber!;

    // Success confirmation page
    await page.waitForURL(/\/checkout\/success/, { timeout: 15_000 });
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/thank you, rahim/i);
    await expect(page.getByTestId("confirmed-order-number")).toHaveText(orderNumber);
    await expect(page.getByTestId("print-receipt-btn")).toBeVisible();

    // Copy order number triggers toast confirmation
    await page.getByTestId("copy-order-number-btn").click();
    await expect(page.getByRole("status").filter({ hasText: /order number copied/i })).toBeVisible();

    // Navigate to /track lookup and track the newly placed order
    await page.goto("/track");
    await expect(page.getByRole("heading", { level: 1, name: /track your order/i })).toBeVisible();
    await page.locator('input[name="orderNumber"]').fill(orderNumber);
    await page.getByRole("button", { name: /track order/i }).click();

    await page.waitForURL(new RegExp(`/track/${encodeURIComponent(orderNumber)}`), { timeout: 15_000 });
    await expect(page.getByTestId("tracked-order-number")).toHaveText(orderNumber);
    await expect(page.getByRole("list", { name: /order fulfillment timeline/i })).toBeVisible();
    await expect(page.getByTestId("print-receipt-btn")).toBeVisible();
    await expectNoCriticalAxe(page, "main");

    // Public (unauthenticated) tracking must not expose raw OrderStatusHistory.note or PII
    const publicCtx = await browser.newContext();
    const publicPage = await publicCtx.newPage();
    await publicPage.goto(`/track/${encodeURIComponent(orderNumber)}`);
    await expect(publicPage.getByTestId("tracked-order-number")).toHaveText(orderNumber);
    await expect(publicPage.locator("main")).not.toContainText("Order placed");
    await expect(publicPage.locator("main")).not.toContainText("Rahim Uddin");
    await expect(publicPage.locator("main")).not.toContainText("House 42");
    await publicCtx.close();
  });

  test("double-submit protection: rapid clicks fire one POST with Idempotency-Key and never flash empty bag", async ({
    page,
    viewport
  }) => {
    const vpWidth = viewport?.width ?? 1440;
    const { product, variant } = await discoverInStockProduct(page);
    await addProductToBag(page, product.slug, variant, vpWidth);

    await page.goto("/checkout");
    await fillCheckoutSteps(page, `double-${Date.now()}@example.com`);

    const idempotencyKeys: string[] = [];
    await page.route("**/api/orders", async (route) => {
      if (route.request().method() !== "POST") {
        await route.continue();
        return;
      }
      idempotencyKeys.push(route.request().headers()["idempotency-key"] ?? "");
      await new Promise((r) => setTimeout(r, 350));
      await route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({
          orderId: "test-order-id",
          orderNumber: "ATC-DOUBLE-0001",
          status: "PENDING",
          grandTotal: variant.price,
          paymentStatus: "PENDING",
          paymentUrl: null
        })
      });
    });
    let releaseClear!: () => void;
    const clearGate = new Promise<void>((resolve) => {
      releaseClear = resolve;
    });
    await page.route("**/api/cart/clear", async (route) => {
      await clearGate;
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true }) });
    });

    const placeBtn = page.getByTestId("place-order-button");
    await expect(placeBtn).toBeEnabled();
    await placeBtn.dblclick();
    await expect(placeBtn).toBeDisabled();
    await expect(page.getByTestId("checkout-redirecting")).toBeVisible();
    await expect(page.locator("main")).not.toContainText(/your shopping bag is empty/i);
    releaseClear();

    await page.waitForURL(/\/checkout\/success\?orderId=ATC-DOUBLE-0001/, { timeout: 10_000 });
    expect(idempotencyKeys).toHaveLength(1);
    expect(idempotencyKeys[0]).toMatch(/^chk_/);
    await page.unroute("**/api/cart/clear");
    await page.unroute("**/api/orders");
  });

  test("rejects spoofed /checkout/success without wiping cart and handles malformed /track params", async ({
    page,
    viewport
  }) => {
    const vpWidth = viewport?.width ?? 1440;
    const { product, variant } = await discoverInStockProduct(page);
    await addProductToBag(page, product.slug, variant, vpWidth);

    await page.goto("/checkout/success?orderId=FAKE-SPOOF-999&name=Attacker&total=1");
    await expect(page.locator("main")).toContainText(/no recent order confirmation found/i);
    await expect(page.locator("main")).not.toContainText("Attacker");
    await expect(page.getByTestId("confirmed-order-number")).toHaveCount(0);

    // Cart must still hold the item (not wiped by unverified query string)
    await page.goto("/cart");
    await expect(page.locator("main")).toContainText(product.name);

    // Encoded '%' sequence (Next.js decodes %25 -> '%', yielding raw 'ORD%ZZ' in params) must not throw 500 URIError
    const malformedRes = await page.goto("/track/ORD%25ZZ");
    expect(malformedRes?.status()).toBe(200);
    await expect(page.locator("main")).toContainText(/not found/i);
  });

  test("validates BD phone, WAI-ARIA accordion markup, Division -> District cascade, zero overflow, and axe clean", async ({
    page,
    viewport
  }) => {
    const vpWidth = viewport?.width ?? 1440;
    const { product, variant } = await discoverInStockProduct(page, true);
    await addProductToBag(page, product.slug, variant, vpWidth);

    await page.goto("/checkout");
    await expect(page.getByRole("heading", { level: 1, name: /checkout/i })).toBeVisible();
    const phoneInput = page.locator("#phone");
    await expect(phoneInput).toBeVisible();

    // Valid HTML5/WAI-ARIA accordion: button inside h2, phrasing-only inside button, aria-controls only when expanded
    const accordionAudit = await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>("main h2 > button[aria-expanded]"));
      return buttons.map((btn) => {
        const expanded = btn.getAttribute("aria-expanded") === "true";
        const controls = btn.getAttribute("aria-controls");
        return {
          expanded,
          hasBlockChild: Boolean(btn.querySelector("div, p, h1, h2, h3, h4, section")),
          controlsValid: expanded ? Boolean(controls && document.getElementById(controls)) : controls === null
        };
      });
    });
    expect(accordionAudit).toHaveLength(4);
    for (const item of accordionAudit) {
      expect(item.hasBlockChild).toBe(false);
      expect(item.controlsValid).toBe(true);
    }

    // Font size >= 16px on inputs & touch targets >= 44px
    expect(await phoneInput.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(16);
    expect((await phoneInput.boundingBox())!.height).toBeGreaterThanOrEqual(44);

    // Invalid BD phone blocks progression
    await page.locator("#fullName").fill("Nadia Karim");
    await page.locator("#email").fill("nadia@example.com");
    await phoneInput.fill("01212345678");
    await page.getByRole("button", { name: /continue to address/i }).click();
    await expect(page.getByTestId("checkout-step-contact").getByRole("alert")).toBeVisible();

    // Valid spaced BD phone normalizes and unlocks Step 2
    await phoneInput.fill("018 1234-5678");
    await expect(page.getByTestId("phone-normalized-preview")).toContainText("+8801812345678");
    await page.getByRole("button", { name: /continue to address/i }).click();

    // Division -> District cascade updates Outside Dhaka shipping fee in glass summary
    const summaryCard = page.locator("aside.glass[data-testid='checkout-summary']");
    await expect(summaryCard).toBeVisible();
    await page.locator("#division").selectOption("Chattogram");
    await expect(page.locator("#city")).toHaveValue("Chattogram");
    await expect(summaryCard).toContainText(/outside dhaka/i);
    if (variant.price < 300_000) {
      await expect(summaryCard).toContainText("BDT 150");
    }

    // Zero horizontal overflow & axe-core clean
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
    await expectNoCriticalAxe(page, "main");
  });

  test("product page discovered from /shop has valid JSON-LD schema", async ({ page }) => {
    await page.goto("/shop");
    const firstProductLink = page.locator("a[href^='/products/']").first();
    await expect(firstProductLink).toBeVisible();
    await firstProductLink.click();

    await page.waitForURL(/\/products\/[^/]+/);
    const headingText = ((await page.getByRole("heading", { level: 1 }).textContent()) ?? "").trim();
    expect(headingText.length).toBeGreaterThan(0);

    const ld = await page.locator('script[type="application/ld+json"]').first().textContent();
    expect(ld).not.toBeNull();
    const parsed = JSON.parse(ld!) as { "@type"?: string; name?: string };
    expect(parsed["@type"]).toBe("Product");
    expect(typeof parsed.name).toBe("string");
  });

  test("sitemap.xml and robots.txt are accessible", async ({ page }) => {
    const sitemapRes = await page.request.get("/sitemap.xml");
    expect(sitemapRes.status()).toBe(200);

    const robotsRes = await page.request.get("/robots.txt");
    expect(robotsRes.status()).toBe(200);
    expect(await robotsRes.text()).toMatch(/user-agent/i);
  });
});

test.describe("AI chat API", () => {
  test("returns product matches for shopping query", async ({ request }) => {
    const response = await request.post("/api/ai/chat", {
      data: { message: "shirt under 3000" }
    });
    expect(response.ok()).toBe(true);
    const body = (await response.json()) as { intent: string; products: unknown[] };
    expect(body.intent).toBe("PRODUCT_SEARCH");
    expect(Array.isArray(body.products)).toBe(true);
  });

  test("returns knowledge base answer for shipping query", async ({ request }) => {
    const response = await request.post("/api/ai/chat", {
      data: { message: "how long does delivery take?" }
    });
    expect(response.ok()).toBe(true);
    const body = (await response.json()) as { text: string };
    expect(typeof body.text).toBe("string");
    expect(body.text.length).toBeGreaterThan(0);
  });

  test("rejects empty message", async ({ request }) => {
    const response = await request.post("/api/ai/chat", {
      data: { message: "" }
    });
    expect(response.status()).toBe(422);
  });
});
