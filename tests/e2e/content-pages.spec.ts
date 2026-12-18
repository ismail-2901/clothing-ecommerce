import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const CONTENT_ROUTES = [
  "/offers",
  "/about",
  "/contact",
  "/faq",
  "/shipping",
  "/returns",
  "/privacy",
  "/terms"
] as const;

async function expectFullPageHealthy(page: Page) {
  const hasOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth
  );
  expect(hasOverflow).toBe(false);

  const { violations } = await new AxeBuilder({ page }).analyze();
  const severe = violations.filter(
    (v) => v.impact === "serious" || v.impact === "critical"
  );
  expect(severe).toEqual([]);
}

async function expectEditorialHeader(page: Page) {
  await expect(page.locator("main")).toHaveCount(1);
  await expect(page.getByRole("navigation", { name: "Breadcrumb" })).toBeVisible();

  const h1 = page.getByRole("heading", { level: 1 });
  await expect(h1).toBeVisible();
  const styles = await h1.evaluate((el) => {
    const cs = getComputedStyle(el);
    return {
      fontSize: parseFloat(cs.fontSize),
      fontFamily: cs.fontFamily
    };
  });
  expect(styles.fontSize).toBeGreaterThanOrEqual(28);
  expect(styles.fontFamily.toLowerCase()).toContain("instrument");

  const invalidDisplayNodes = await page.locator("main .font-display").evaluateAll((els) =>
    els
      .map((el) => {
        const cs = getComputedStyle(el);
        return {
          tag: el.tagName,
          fontSize: parseFloat(cs.fontSize),
          fontWeight: parseInt(cs.fontWeight, 10)
        };
      })
      .filter((info) => info.fontSize < 28 || info.fontWeight >= 600 || info.tag === "P")
  );
  expect(invalidDisplayNodes).toEqual([]);
}

test.describe("Content, Policy, Offers & Error Pages", () => {
  for (const route of CONTENT_ROUTES) {
    test(`${route} returns HTTP 200 with editorial typography, breadcrumbs, zero overflow, and full-page axe pass`, async ({
      page
    }) => {
      const res = await page.goto(route);
      expect(res?.status()).toBe(200);

      await expectEditorialHeader(page);
      await expectFullPageHealthy(page);
    });
  }

  test("404 routes render editorial EmptyState actions, zero overflow, and full-page axe pass", async ({
    page
  }) => {
    const missingRouteRes = await page.goto("/nonexistent-elaris-route-404");
    expect(missingRouteRes?.status()).toBe(404);

    for (const targetPath of [
      "/nonexistent-elaris-route-404",
      "/products/nonexistent-elaris-item-404"
    ]) {
      const res = await page.goto(targetPath);
      if (targetPath === "/nonexistent-elaris-route-404") {
        expect(res?.status()).toBe(404);
      } else {
        // Streamed segment with loading.tsx renders StorefrontNotFound with noindex
        expect([200, 404]).toContain(res?.status());
        await expect(page.getByRole("navigation", { name: "Breadcrumb" })).toBeVisible();
      }

      await expect(page.locator("main")).toHaveCount(1);
      const h1 = page.getByRole("heading", { level: 1, name: /page not found/i });
      await expect(h1).toBeVisible();
      const h1Size = await h1.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
      expect(h1Size).toBeGreaterThanOrEqual(28);

      const shopLink = page.getByRole("link", { name: /continue shopping/i });
      const homeLink = page.getByRole("link", { name: /back to home/i });
      await expect(shopLink).toBeVisible();
      await expect(homeLink).toBeVisible();

      for (const cta of [shopLink, homeLink]) {
        const box = await cta.boundingBox();
        expect(box).not.toBeNull();
        expect(box!.height).toBeGreaterThanOrEqual(44);
      }

      await expectFullPageHealthy(page);
    }
  });

  test("/offers copies coupon code with toast confirmation and handles clipboard errors honestly", async ({
    page
  }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: {
          writeText: async (text: string) => {
            (window as unknown as { __copiedTexts?: string[] }).__copiedTexts ??= [];
            (window as unknown as { __copiedTexts: string[] }).__copiedTexts.push(text);
          }
        }
      });
    });

    await page.goto("/offers");
    const copyBtn = page.getByRole("button", { name: /copy code/i }).first();
    await expect(copyBtn).toBeVisible();

    const btnBox = await copyBtn.boundingBox();
    expect(btnBox).not.toBeNull();
    expect(btnBox!.height).toBeGreaterThanOrEqual(44);
    expect(btnBox!.width).toBeGreaterThanOrEqual(44);

    await copyBtn.click();

    const notifications = page.getByRole("region", { name: "Notifications" });
    await expect(
      notifications.getByRole("status").filter({ hasText: /copied/i })
    ).toBeVisible();

    // When clipboard fails, never fake success — show danger alert toast
    await page.evaluate(() => {
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: {
          writeText: async () => {
            throw new Error("Clipboard blocked");
          }
        }
      });
    });

    await page.getByRole("button", { name: /copy|copied/i }).first().click();
    await expect(
      notifications.getByRole("alert").filter({ hasText: /could not copy/i })
    ).toBeVisible();
  });

  test("/contact validates fields accessibly, uses >=16px inputs, and submits with toast feedback", async ({
    page
  }) => {
    let posted = false;
    await page.route("**/api/contact", async (route) => {
      posted = true;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ ok: true })
      });
    });

    await page.goto("/contact");

    const nameInput = page.locator("main").getByLabel(/full name/i);
    const emailInput = page.locator("main").getByLabel(/email address/i);
    const msgInput = page.locator("main").getByLabel(/message/i);
    const submitBtn = page.locator("main button[type='submit']");

    for (const field of [nameInput, emailInput, msgInput]) {
      await expect(field).toBeVisible();
      const size = await field.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
      expect(size).toBeGreaterThanOrEqual(16);
      const box = await field.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.height).toBeGreaterThanOrEqual(44);
    }

    // Submit empty / short message -> inline validation errors, no POST
    await expect(async () => {
      await nameInput.fill("Aisha");
      await emailInput.fill("not-an-email");
      await msgInput.fill("Hi");
      await submitBtn.click();
      await expect(page.locator("main [role='alert']").first()).toBeVisible({ timeout: 1000 });
    }).toPass({ timeout: 8000 });
    expect(posted).toBe(false);

    // Valid submission -> toast + confirmation state
    await nameInput.fill("Aisha Rahman");
    await emailInput.fill("aisha@example.com");
    await msgInput.fill("Could you confirm sizing for the linen shirt in size M?");
    await submitBtn.click();

    const notifications = page.getByRole("region", { name: "Notifications" });
    await expect(
      notifications.getByRole("status").filter({ hasText: /message sent/i })
    ).toBeVisible();
    await expect(page.getByRole("heading", { name: /message sent/i })).toBeVisible();

    await page.unroute("**/api/contact");
  });

  test("FloatingAssistant clears MobileTabBar, stays clean under full-page axe open & closed, and hides on PDP & checkout", async ({
    page,
    viewport
  }) => {
    await page.route("**/api/ai/chat", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          intent: "GENERAL_SUPPORT",
          text: "Returns are accepted within 14 days of delivery.",
          products: []
        })
      });
    });

    await page.goto("/faq");

    const trigger = page.getByRole("button", { name: /ask elaris ai/i });
    await expect(trigger).toBeVisible();
    const triggerBox = await trigger.boundingBox();
    expect(triggerBox).not.toBeNull();
    expect(triggerBox!.height).toBeGreaterThanOrEqual(44);
    expect(triggerBox!.width).toBeGreaterThanOrEqual(44);

    if (viewport && viewport.width < 1024) {
      const tabBar = page.getByRole("navigation", { name: "Mobile bottom navigation" });
      await expect(tabBar).toBeVisible();
      const tabBarBox = await tabBar.boundingBox();
      expect(tabBarBox).not.toBeNull();
      expect(triggerBox!.y + triggerBox!.height).toBeLessThanOrEqual(tabBarBox!.y);
    }

    // Open assistant panel and verify full-page axe (no label-content-name-mismatch)
    await trigger.click();
    const closeBtn = page.getByRole("button", { name: /close elaris ai/i });
    await expect(closeBtn).toBeVisible();

    const chatInput = page.locator("#assistant-message");
    await expect(chatInput).toBeVisible();
    const inputFont = await chatInput.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    expect(inputFont).toBeGreaterThanOrEqual(16);

    await expectFullPageHealthy(page);

    // Send a quick suggestion
    await page.getByRole("button", { name: "Return policy", exact: true }).click();
    await expect(page.getByText("Returns are accepted within 14 days of delivery.")).toBeVisible();

    await closeBtn.click();
    await expect(chatInput).toBeHidden();

    // Hidden on PDP (/products/*) and /checkout
    await page.goto("/shop");
    const firstProductHref = await page
      .locator("main a[href^='/products/']")
      .first()
      .getAttribute("href");
    expect(firstProductHref).toBeTruthy();

    await page.goto(firstProductHref!);
    await expect(page.getByRole("button", { name: /elaris ai/i })).toHaveCount(0);

    await page.goto("/checkout");
    await expect(page.getByRole("button", { name: /elaris ai/i })).toHaveCount(0);

    await page.unroute("**/api/ai/chat");
  });
});
