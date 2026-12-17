import { expect, test } from "@playwright/test";

test.use({ colorScheme: "dark" });

test("site stays light for dark-OS visitors until storefront migration", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).not.toHaveAttribute("data-theme", "dark");
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(bg).toBe("rgb(246, 242, 236)");
});
