import { expect, test } from "@playwright/test";

test.use({ colorScheme: "dark" });

test("site stays light for dark-OS visitors until storefront migration", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).not.toHaveAttribute("data-theme", "dark");
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(bg).toBe("rgb(246, 242, 236)");
});

test("PDP dark: utilities do not trigger under OS dark mode", async ({ page }) => {
  await page.goto("/shop");
  const firstHref = await page.locator('a[href^="/products/"]').first().getAttribute("href");
  expect(firstHref).toBeTruthy();
  await page.goto(firstHref!);

  const trustCard = page
    .locator("main")
    .getByText("Complimentary Delivery", { exact: true })
    .locator("xpath=ancestor::div[2]");
  await expect(trustCard).toBeVisible();
  // Resolve any CSS color space (oklab/oklch/rgba) to sRGB via 1x1 canvas:
  // bg-stone-50/60 resolves near ~250; dark:bg-stone-900/40 drops near ~28
  const redChannel = await trustCard.evaluate((el) => {
    const bg = getComputedStyle(el).backgroundColor;
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1, 1);
    return ctx.getImageData(0, 0, 1, 1).data[0];
  });
  expect(redChannel).toBeGreaterThan(200);
});

