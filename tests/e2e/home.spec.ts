import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("Homepage & Editorial Hero", () => {
  test("exposes the primary shopping path and editorial hero LCP image", async ({ page }) => {
    await page.goto("/");

    const hero = page.locator("section.elaris-hero").filter({ visible: true }).first();
    await expect(hero).toBeVisible();

    const heroH1 = hero.locator("h1").first();
    await expect(heroH1).toBeVisible();
    const fontSize = await heroH1.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    expect(fontSize).toBeGreaterThanOrEqual(40);

    // First hero campaign image must be eagerly loaded with high fetchPriority for LCP
    const heroImg = hero.locator("img").first();
    await expect(heroImg).toBeVisible();
    await expect(heroImg).toHaveAttribute("fetchpriority", "high");
    const heroImgProps = await heroImg.evaluate((el) => {
      const img = el as HTMLImageElement;
      return {
        loading: img.getAttribute("loading"),
        complete: img.complete,
        naturalWidth: img.naturalWidth
      };
    });
    expect(heroImgProps.loading).not.toBe("lazy");
    expect(heroImgProps.complete).toBe(true);
    expect(heroImgProps.naturalWidth).toBeGreaterThan(0);

    // Glass slide controls meet 44x44px touch targets and advance slides
    const nextBtn = hero.getByRole("button", { name: "Next slide" });
    await expect(nextBtn).toBeVisible();
    const nextBox = await nextBtn.boundingBox();
    expect(nextBox).not.toBeNull();
    expect(nextBox!.width).toBeGreaterThanOrEqual(44);
    expect(nextBox!.height).toBeGreaterThanOrEqual(44);

    const initialText = await heroH1.innerText();
    await nextBtn.click();
    await expect(heroH1).not.toHaveText(initialText);

    // Return to first slide so primary /shop CTA navigates to catalog
    await hero.getByRole("button", { name: "Previous slide" }).click();
    const shopLink = hero.locator("a[href='/shop'], a[href^='/shop?']").filter({ visible: true }).first();
    await expect(shopLink).toBeVisible();
    await shopLink.click();
    await expect(page).toHaveURL(/\/shop/);
  });

  test("renders all 7 homepage sections with accurate storePolicies copy", async ({ page }) => {
    await page.goto("/");
    const main = page.locator("main");

    // 2. Category rail
    await expect(main.locator("a[href='/shop?category=women']").first()).toBeVisible();
    await expect(main.locator("a[href='/shop?category=men']").first()).toBeVisible();
    await expect(main.locator("a[href='/shop?category=accessories']").first()).toBeVisible();
    await expect(main.locator("a[href='/offers']").first()).toBeVisible();

    // 3. New In product rail
    await expect(main.getByRole("heading", { name: /new in/i })).toBeVisible();

    // 4. Editorial lookbook split
    await expect(main.getByRole("heading", { name: /form, function & fluidity/i })).toBeVisible();

    // 5. Active offers strip CTA -> /offers
    const offersSection = main.getByRole("region", { name: /active offers/i });
    await expect(offersSection).toBeVisible();
    await expect(offersSection.locator("a[href='/offers']")).toBeVisible();

    // 6. Trust row reflects config/store.ts policies (৳3,000 and 14-day returns, not stale ৳5,000 / 7-day)
    const trustSection = main.getByRole("region", { name: /why shop with elaris/i });
    await expect(trustSection).toBeVisible();
    await expect(trustSection).toContainText("৳3,000");
    await expect(trustSection).toContainText(/14[- ]day/i);
    await expect(trustSection).not.toContainText("৳5,000");
    await expect(trustSection).not.toContainText(/7[- ]day/i);
  });

  test("newsletter strip validates input and reports success and error via toast", async ({
    page
  }) => {
    await page.route("**/api/newsletter", async (route) => {
      const postData = route.request().postDataJSON() as { email?: string } | null;
      if (postData?.email === "fail@elaris.test") {
        await route.fulfill({
          status: 500,
          contentType: "application/json",
          body: JSON.stringify({ error: "Newsletter service unavailable." })
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          message: "Thank you for subscribing to ELARIS updates."
        })
      });
    });

    await page.goto("/");
    const newsletterSection = page.locator("main").getByRole("region", { name: /newsletter/i });
    await expect(newsletterSection).toBeVisible();

    const emailInput = newsletterSection.locator("input[type='email']");
    const submitBtn = newsletterSection.getByRole("button", { name: /subscribe/i });
    await expect(emailInput).toBeVisible();
    await expect(submitBtn).toBeVisible();

    // Ensure input font size is >= 16px (prevents iOS Safari auto-zoom)
    const inputFontSize = await emailInput.evaluate((el) =>
      parseFloat(getComputedStyle(el).fontSize)
    );
    expect(inputFontSize).toBeGreaterThanOrEqual(16);

    const notifications = page.getByRole("region", { name: "Notifications" });
    await emailInput.scrollIntoViewIfNeeded();

    // Server error feedback via useToast() (retry safely if WebKit hydrates mid-fill)
    await expect(async () => {
      await emailInput.fill("fail@elaris.test");
      await expect(emailInput).toHaveValue("fail@elaris.test");
      await submitBtn.click();
      await expect(
        notifications.getByRole("alert").filter({ hasText: /newsletter service unavailable/i })
      ).toBeVisible({ timeout: 2000 });
    }).toPass({ timeout: 10_000 });

    await expect(
      newsletterSection.getByRole("alert").filter({ hasText: /newsletter service unavailable/i })
    ).toBeVisible();

    // Success feedback via useToast()
    await emailInput.fill("reader@elaris.test");
    await expect(emailInput).toHaveValue("reader@elaris.test");
    await submitBtn.click();
    const successToast = notifications
      .getByRole("status")
      .filter({ hasText: /thank you for subscribing to elaris updates/i });
    await expect(successToast).toBeVisible();
  });

  test("zero horizontal overflow and zero serious/critical axe violations on homepage", async ({
    page
  }) => {
    await page.goto("/");

    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(hasOverflow).toBe(false);

    const axeResults = await new AxeBuilder({ page }).include("main").analyze();
    expect(
      axeResults.violations.filter((v) => v.impact === "serious" || v.impact === "critical")
    ).toEqual([]);
  });
});
